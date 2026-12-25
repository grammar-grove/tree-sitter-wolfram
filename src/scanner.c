#include "tree_sitter/alloc.h"
#include "tree_sitter/parser.h"
#include <string.h>
#include <wctype.h>

enum TokenType {
    COMMENT,
    // Stands for the `Null` after a `;` that ends an expression, or the missing end of a span.
    NO_EXPRESSION,
    // Ends a top level expression.
    NEWLINE,
    // Zero width, between two operands that are multiplied by standing next to each other.
    IMPLICIT_TIMES,
    STRING_CONTENT,
    PARENTHESIS_BEGIN,
    PARENTHESIS_END,
    APPLY_BEGIN,
    APPLY_END,
    PART_BEGIN,
    PART_END,
    LIST_BEGIN,
    LIST_END,
    ASSOCIATION_BEGIN,
    ASSOCIATION_END,
    // The digits of `0..`.
    INTEGER_BEFORE_REPEATED,
    // Never used by the grammar: only valid while the parser is recovering from an error.
    ERROR_SENTINEL,
};

enum Bracket { PARENTHESIS, APPLY, PART, LIST, ASSOCIATION };

// The open brackets, innermost last. Deeper nesting is a parse error.
typedef struct {
    uint16_t depth;
    uint8_t open[TREE_SITTER_SERIALIZATION_BUFFER_SIZE];
} Scanner;

void *tree_sitter_wolfram_external_scanner_create(void) { return ts_calloc(1, sizeof(Scanner)); }

void tree_sitter_wolfram_external_scanner_destroy(void *payload) { ts_free(payload); }

unsigned tree_sitter_wolfram_external_scanner_serialize(void *payload, char *buffer) {
    Scanner *scanner = payload;
    memcpy(buffer, scanner->open, scanner->depth);
    return scanner->depth;
}

void tree_sitter_wolfram_external_scanner_deserialize(void *payload, const char *buffer, unsigned length) {
    Scanner *scanner = payload;
    scanner->depth = (uint16_t)length;
    if (length > 0) {
        memcpy(scanner->open, buffer, length);
    }
}

static void advance(TSLexer *lexer) { lexer->advance(lexer, false); }

static void skip(TSLexer *lexer) { lexer->advance(lexer, true); }

static bool accept(TSLexer *lexer, enum TokenType token) {
    lexer->result_symbol = token;
    return true;
}

static bool open_bracket(Scanner *scanner, TSLexer *lexer, enum Bracket bracket, enum TokenType token) {
    if (scanner->depth >= TREE_SITTER_SERIALIZATION_BUFFER_SIZE) {
        return false;
    }
    scanner->open[scanner->depth++] = (uint8_t)bracket;
    lexer->mark_end(lexer);
    return accept(lexer, token);
}

static bool close_bracket(Scanner *scanner, TSLexer *lexer, enum TokenType token) {
    if (scanner->depth > 0) {
        scanner->depth--;
    }
    lexer->mark_end(lexer);
    return accept(lexer, token);
}

// After `(*`. Comments nest.
static bool comment_body(TSLexer *lexer) {
    unsigned depth = 1;
    int32_t previous = 0;
    while (!lexer->eof(lexer)) {
        int32_t c = lexer->lookahead;
        advance(lexer);
        if (previous == '(' && c == '*') {
            depth++;
            c = 0;
        } else if (previous == '*' && c == ')') {
            if (--depth == 0) {
                lexer->mark_end(lexer);
                return true;
            }
            c = 0;
        }
        previous = c;
    }
    return false;
}

// `\[Name]` characters that are operators, so that no multiplication is implied before them.
static bool is_operator_name(const char *name, size_t length) {
    if (length >= 5 && strcmp(name + length - 5, "Arrow") == 0) {
        return true;
    }
    static const char *const OPERATORS[] = {"Rule", "RuleDelayed", "Equal", "NotEqual", "LessEqual", "GreaterEqual", "And", "Or", "Not", "Element", "Function", "Transpose", "Conjugate", "ConjugateTranspose", "SmallCircle", "CircleDot", "Diamond", "Wedge", "Vee", "CircleTimes", "CenterDot", "Cross", "Star", "VerticalTilde", "Coproduct", "CirclePlus", "CircleMinus", "PlusMinus", "Divide", "DirectedEdge", "UndirectedEdge", "Congruent", "NotElement", "Subset", "Superset", "Intersection", "Union", "Xor", "Equivalent", "Implies", NULL};
    for (unsigned i = 0; OPERATORS[i] != NULL; i++) {
        if (strcmp(name, OPERATORS[i]) == 0) {
            return true;
        }
    }
    return false;
}

// Whether what follows can be the right operand of an implied multiplication.
static bool starts_operand(TSLexer *lexer, bool spaced) {
    int32_t c = lexer->lookahead;
    if (c == '"' || c == '#' || c == '%' || c == '$' || c == '`' || c == '{') {
        return true;
    }
    if (c == '_') {
        return spaced;
    }
    // The Greek block is tested apart, as `iswalpha` depends on the locale.
    return iswalnum((wint_t)c) || (c >= 0x391 && c <= 0x3c9);
}

// After the backslash of `\[Name]`: whether the name is a letter and not an operator.
static bool is_letter_name(TSLexer *lexer) {
    if (lexer->lookahead == ':') {
        return true; // `\:xxxx`, a character written as its code point.
    }
    if (lexer->lookahead != '[') {
        return false;
    }
    advance(lexer);
    char name[64] = {0};
    size_t length = 0;
    while (length < sizeof(name) - 1 && iswalpha((wint_t)lexer->lookahead)) {
        name[length++] = (char)lexer->lookahead;
        advance(lexer);
    }
    return !is_operator_name(name, length);
}

// May look one character ahead, so the token's end must already be marked.
static bool is_closer(TSLexer *lexer) {
    int32_t c = lexer->lookahead;
    // A lone `&` or `;`: `&&` is an operator and `;;` a span.
    if (c == '&' || c == ';') {
        advance(lexer);
        return lexer->lookahead != c;
    }
    return c == ']' || c == ')' || c == '}' || c == '|' || c == ',' || lexer->eof(lexer);
}

bool tree_sitter_wolfram_external_scanner_scan(void *payload, TSLexer *lexer, const bool *valid_symbols) {
    Scanner *scanner = payload;
    bool recovering = valid_symbols[ERROR_SENTINEL];

    if (valid_symbols[STRING_CONTENT] && !recovering) {
        bool has_content = false;
        while (!lexer->eof(lexer) && lexer->lookahead != '"' && lexer->lookahead != '\\') {
            advance(lexer);
            has_content = true;
        }
        lexer->mark_end(lexer);
        return has_content && accept(lexer, STRING_CONTENT);
    }

    bool spaced = false;
    bool newline = false;
    for (;;) {
        if (lexer->lookahead == '\n') {
            if (valid_symbols[NO_EXPRESSION] && !recovering && scanner->depth == 0) {
                lexer->mark_end(lexer);
                return accept(lexer, NO_EXPRESSION);
            }
            if (valid_symbols[NEWLINE] && !recovering && scanner->depth == 0) {
                advance(lexer);
                lexer->mark_end(lexer);
                return accept(lexer, NEWLINE);
            }
            newline = true;
        } else if (lexer->lookahead == '\\') {
            // A backslash at the end of a line joins the next one; the internal lexer cannot skip it before a
            // bracket.
            lexer->mark_end(lexer);
            advance(lexer);
            if (lexer->lookahead == '\r') {
                advance(lexer);
            }
            if (lexer->lookahead != '\n') {
                return valid_symbols[IMPLICIT_TIMES] && !recovering && is_letter_name(lexer) &&
                       accept(lexer, IMPLICIT_TIMES);
            }
        } else if (!iswspace((wint_t)lexer->lookahead)) {
            break;
        }
        spaced = true;
        skip(lexer);
    }
    lexer->mark_end(lexer);

    if (lexer->lookahead == '(') {
        advance(lexer);
        if (lexer->lookahead == '*') {
            advance(lexer);
            // An unterminated comment runs to the end as a token no rule accepts, so it is scanned only once.
            if (comment_body(lexer)) {
                return accept(lexer, COMMENT);
            }
            lexer->mark_end(lexer);
            return accept(lexer, ERROR_SENTINEL);
        }
        if (valid_symbols[IMPLICIT_TIMES] && !recovering) {
            return accept(lexer, IMPLICIT_TIMES);
        }
        return valid_symbols[PARENTHESIS_BEGIN] &&
               open_bracket(scanner, lexer, PARENTHESIS, PARENTHESIS_BEGIN);
    }

    if (valid_symbols[NO_EXPRESSION] && !recovering) {
        // `&` and `;` are the closers that `is_closer` looks past.
        bool looked_ahead = lexer->lookahead == '&' || lexer->lookahead == ';';
        if (is_closer(lexer)) {
            return accept(lexer, NO_EXPRESSION);
        }
        if (looked_ahead) {
            return false;
        }
    }

    if (valid_symbols[INTEGER_BEFORE_REPEATED] && !recovering && lexer->lookahead >= '0' && lexer->lookahead <= '9') {
        while (lexer->lookahead >= '0' && lexer->lookahead <= '9') {
            advance(lexer);
        }
        lexer->mark_end(lexer);
        if (lexer->lookahead != '.') {
            return false;
        }
        advance(lexer);
        return lexer->lookahead == '.' && accept(lexer, INTEGER_BEFORE_REPEATED);
    }

    switch (lexer->lookahead) {
    case ')':
        advance(lexer);
        return valid_symbols[PARENTHESIS_END] && close_bracket(scanner, lexer, PARENTHESIS_END);
    case '[':
        advance(lexer);
        if (lexer->lookahead == '[' && valid_symbols[PART_BEGIN]) {
            advance(lexer);
            return open_bracket(scanner, lexer, PART, PART_BEGIN);
        }
        return valid_symbols[APPLY_BEGIN] && open_bracket(scanner, lexer, APPLY, APPLY_BEGIN);
    case ']':
        advance(lexer);
        if (scanner->depth > 0 && scanner->open[scanner->depth - 1] == PART) {
            if (lexer->lookahead != ']' || !valid_symbols[PART_END]) {
                return false;
            }
            advance(lexer);
            return close_bracket(scanner, lexer, PART_END);
        }
        return valid_symbols[APPLY_END] && close_bracket(scanner, lexer, APPLY_END);
    case '{':
        if (valid_symbols[IMPLICIT_TIMES] && !recovering) {
            return accept(lexer, IMPLICIT_TIMES);
        }
        advance(lexer);
        return valid_symbols[LIST_BEGIN] && open_bracket(scanner, lexer, LIST, LIST_BEGIN);
    case '}':
        advance(lexer);
        return valid_symbols[LIST_END] && close_bracket(scanner, lexer, LIST_END);
    case '<':
        advance(lexer);
        if (lexer->lookahead != '|') {
            return false;
        }
        if (valid_symbols[IMPLICIT_TIMES] && !recovering) {
            return accept(lexer, IMPLICIT_TIMES);
        }
        advance(lexer);
        return valid_symbols[ASSOCIATION_BEGIN] &&
               open_bracket(scanner, lexer, ASSOCIATION, ASSOCIATION_BEGIN);
    case '|':
        advance(lexer);
        if (lexer->lookahead != '>') {
            return false;
        }
        advance(lexer);
        return valid_symbols[ASSOCIATION_END] && close_bracket(scanner, lexer, ASSOCIATION_END);
    default:
        break;
    }

    // A newline that did not end the expression separates the operands like any other space.
    if (valid_symbols[IMPLICIT_TIMES] && !recovering && !lexer->eof(lexer)) {
        return starts_operand(lexer, spaced || newline) && accept(lexer, IMPLICIT_TIMES);
    }
    return false;
}
