// Operator precedence follows Precedence[] of the Wolfram Language:
// https://reference.wolfram.com/language/tutorial/OperatorInputForms.html ~keep

const LETTER =
  "(?:[\\p{Ll}\\p{Lo}]|\\\\\\[(?:Alpha|Beta|Gamma|Delta|Epsilon|CurlyEpsilon|CurlyTheta|CurlyKappa|CurlyPi|CurlyRho|FinalSigma|Digamma|Koppa|Stigma|Sampi|Zeta|Eta|Theta|Iota|Kappa|Lambda|Mu|Nu|Xi|Omicron|Pi|Rho|Sigma|Tau|Upsilon|Phi|CurlyPhi|Chi|Psi|Omega|Infinity|ExponentialE|ImaginaryI|ImaginaryJ|Degree|Bullet|Ellipsis|AlignmentMarker|FreeformPrompt|Placeholder|SelectionPlaceholder|EmptySet|HBar|Micro|Angstrom|Formal[A-Za-z]+|Script[A-Za-z]+|DoubleStruck[A-Za-z]+|Gothic[A-Za-z]+)\\]|\\\\:[0-9a-fA-F]{4})";
const UPPER = "(?:[$\\p{Lu}]|\\\\\\[Capital[A-Za-z]+\\])";
const FIRST = `(?:${LETTER}|${UPPER})`;
const REST = `(?:${FIRST}|[\\p{N}])*`;
const CONTEXT = `\`?(?:${FIRST}${REST}\`)*`;
const HEAD = `(?:\\.|${CONTEXT}${FIRST}${REST})?`;

// Left associative operators that the tree keeps flat: `a + b + c` is one node. ~keep
const FLAT = {
  message_name: [750, ["::"]],
  composition: [645, ["@*"]],
  right_composition: [645, ["/*"]],
  string_join: [600, ["<>"]],
  small_circle: [520, ["∘", "\\[SmallCircle]"]],
  circle_dot: [515, ["⊙", "\\[CircleDot]"]],
  non_commutative_multiply: [510, ["**"]],
  dot: [490, ["."]],
  backslash: [460, ["\\"]],
  diamond: [450, ["⋄", "\\[Diamond]"]],
  wedge: [440, ["⋀", "\\[Wedge]"]],
  vee: [440, ["⋁", "\\[Vee]"]],
  circle_times: [425, ["⊗", "\\[CircleTimes]"]],
  center_dot: [420, ["·", "\\[CenterDot]"]],
  times_ast: [400, ["*"]],
  times_cross: [400, ["×", "\\[Cross]"]],
  star: [390, ["⋆", "\\[Star]"]],
  vertical_tilde: [380, ["≀", "\\[VerticalTilde]"]],
  coproduct: [370, ["∐", "\\[Coproduct]"]],
  circle_plus: [330, ["⊕", "\\[CirclePlus]"]],
  plus: [310, ["+"]],
  minus: [310, ["-"]],
  equal_ascii: [290, ["==", "\\[Equal]", "⩵"]],
  unequal_ascii: [290, ["!=", "\\[NotEqual]", "≠"]],
  greater_ascii: [290, [">"]],
  greater_equal_ascii: [290, [">=", "\\[GreaterEqual]", "≥"]],
  less_ascii: [290, ["<"]],
  less_equal_ascii: [290, ["<=", "\\[LessEqual]", "≤"]],
  same_q: [289, ["==="]],
  unsame_q: [289, ["=!="]],
  element: [240, ["\\[Element]", "∈"]],
  and: [215, ["&&", "\\[And]", "∧"]],
  or: [214, ["||", "\\[Or]", "∨"]],
  directed_edge: [265, ["\\[DirectedEdge]"]],
  undirected_edge: [265, ["\\[UndirectedEdge]"]],
  arrow: [125, [/\\\[[A-Za-z]*Arrow\]/]],
  congruent: [290, ["\\[Congruent]"]],
  not_element: [240, ["\\[NotElement]"]],
  subset: [240, ["\\[Subset]"]],
  superset: [240, ["\\[Superset]"]],
  intersection: [305, ["\\[Intersection]"]],
  union: [300, ["\\[Union]"]],
  xor: [214, ["\\[Xor]"]],
  equivalent: [205, ["\\[Equivalent]"]],
  implies: [200, ["\\[Implies]"]],
  alternatives: [160, ["|"]],
  string_expression: [135, ["~~"]],
};

const BINARY_LEFT = {
  circle_minus: [325, ["⊖", "\\[CircleMinus]"]],
  plus_minus: [309, ["±", "\\[PlusMinus]"]],
  per: [470, ["/"]],
  divide: [470, ["÷", "\\[Divide]"]],
  divide_box: [470, ["\\/"]],
  pattern_test: [680, ["?"]],
  pattern: [150, [":"]],
  condition: [130, ["/;"]],
  replace_all: [110, ["/."]],
  replace_repeated: [110, ["//."]],
  apply_to: [70, ["//"]],
};

const BINARY_RIGHT = {
  overscript: [710, ["\\&"]],
  underscript: [710, ["\\+"]],
  subscript: [705, ["\\_"]],
  apply_at: [640, ["@"]],
  map: [620, ["/@"]],
  map_all: [620, ["//@"]],
  apply_atat: [620, ["@@"]],
  apply_atatat: [620, ["@@@"]],
  power: [590, ["^"]],
  two_way_rule: [125, ["<->"]],
  rule_ascii: [120, ["->", "\\[Rule]", "→"]],
  rule_delayed_ascii: [120, [":>", "\\[RuleDelayed]", "⧴"]],
  add_to: [100, ["+="]],
  subtract_from: [100, ["-="]],
  times_by: [100, ["*="]],
  divide_by: [100, ["/="]],
  apply_to_set: [100, ["//="]],
  set: [40, ["="]],
  set_delayed: [40, [":="]],
  up_set: [40, ["^="]],
  up_set_delayed: [40, ["^:="]],
  function_arrow: [40, ["|->", "\\[Function]"]],
};

const PREFIX = {
  pre_increment: [655, ["++"]],
  pre_decrement: [655, ["--"]],
  del: [575, ["∇"]],
  positive: [480, ["+"]],
  negative: [480, ["-"]],
  negative_positive: [480, ["±"]],
  not: [230, ["!", "\\[Not]", "¬"]],
};

const POSTFIX = {
  derivative: [670, [/'+/]],
  increment: [660, ["++"]],
  decrement: [660, ["--"]],
  factorial: [610, ["!"]],
  factorial2: [610, ["!!"]],
  sqrt: [570, ["\\@"]],
  repeated: [170, [".."]],
  repeated_null: [170, ["..."]],
  function_anonymous: [90, ["&"]],
  unset: [40, ["=."]],
  transpose: [670, ["\\[Transpose]"]],
  conjugate: [670, ["\\[Conjugate]"]],
  conjugate_transpose: [670, ["\\[ConjugateTranspose]"]],
};

// `a x b y c`: name, precedence, left operator, right operator. ~keep
const TERNARY = {
  subscript_power: [706, "\\_", "\\%"],
  underoverscript: [710, "\\+", "\\%"],
  overunderscript: [710, "\\&", "\\%"],
  tilde: [630, "~", "~"],
  power_subscript: [590, "\\^", "\\%"],
};

const literal = (spellings) => (spellings.length === 1 ? spellings[0] : choice(...spellings));

// Every rank is negative: an n-ary operator only stays flat while ending it ranks below continuing it. ~keep
const RANK_OFFSET = 3000;
const ranked = (level, rule) => prec(level - RANK_OFFSET, rule);
ranked.left = (level, rule) => prec.left(level - RANK_OFFSET, rule);
ranked.right = (level, rule) => prec.right(level - RANK_OFFSET, rule);

/** The operators that do not fit one of the tables above. */
function specialOperators(add, operator) {
  // `2 x y` is a product written by juxtaposition. ~keep
  add("times_implicit", ($, e) => ranked.left(800, seq(e, repeat1(ranked.left(800, seq($._implicit_times, e))))));
  add("compound_expression", ($, e) =>
    ranked.left(20, seq(e, repeat1(ranked(21, seq($.compound_expression_operator, choice(e, $._no_expression)))))),
  );
  operator("compound_expression_operator", [";"]);
  // `a ;; b ;; step` nests to the left, and either end may be left out. ~keep
  add("span", ($, e) => ranked.left(610, seq(optional(e), $.span_operator, choice(e, $._no_expression))));
  operator("span_operator", [";;"]);
  add("put", ($, e) => ranked.left(60, seq(e, $.put_operator, $._file)));
  operator("put_operator", [">>"]);
  add("put_append", ($, e) => ranked.left(60, seq(e, $.put_append_operator, $._file)));
  operator("put_append_operator", [">>>"]);
  add("get", ($, e) => ranked(1440, seq($.get_operator, $._file)));
  operator("get_operator", ["<<"]);
  add("any_root", ($, e) => ranked.right(1140, seq($.any_root_operator_left, e, $.any_root_operator_right, e)));
  operator("any_root_operator_left", ["\\@"]);
  operator("any_root_operator_right", ["\\%"]);
  add("tag_set", ($, e) =>
    ranked.right(80, seq(choice($._symbol, $.slot), $.tag_set_operator_left, e, $.tag_set_operator_right, e)),
  );
  add("tag_set_delayed", ($, e) =>
    ranked.right(
      80,
      seq(choice($._symbol, $.slot), $.tag_set_delayed_operator_left, e, $.tag_set_delayed_operator_right, e),
    ),
  );
  add("tag_unset", ($, e) =>
    ranked.right(80, seq(choice($._symbol, $.slot), $.tag_unset_operator_left, e, $.tag_unset_operator_right)),
  );
  for (const [name, right] of [
    ["tag_set", "="],
    ["tag_set_delayed", ":="],
    ["tag_unset", "=."],
  ]) {
    operator(`${name}_operator_left`, ["/:"]);
    operator(`${name}_operator_right`, [right]);
  }
}

/** The operator rules, each built once under its own name and once as `*_top` for a whole top level expression. */
function operators() {
  const rules = {};
  const tokens = {};
  const names = [];
  // In the `_top` rule every operand that is not bracketed is a `_top` rule too. ~keep
  const add = (name, build) => {
    names.push(name);
    rules[name] = ($) => build($, $._expr);
    rules[`${name}_top`] = ($) => build($, $._top);
  };
  const operator = (name, spellings) => {
    tokens[name] = (_$) => literal(spellings);
  };

  for (const [name, [level, spellings]] of Object.entries(FLAT)) {
    operator(`${name}_operator`, spellings);
    add(name, ($, e) => ranked.left(2 * level, seq(e, repeat1(ranked(2 * level + 1, seq($[`${name}_operator`], e))))));
  }
  for (const [table, assoc] of [
    [BINARY_LEFT, ranked.left],
    [BINARY_RIGHT, ranked.right],
  ]) {
    for (const [name, [level, spellings]] of Object.entries(table)) {
      operator(`${name}_operator`, spellings);
      add(name, ($, e) => assoc(2 * level, seq(e, $[`${name}_operator`], e)));
    }
  }
  for (const [name, [level, spellings]] of Object.entries(PREFIX)) {
    operator(`${name}_operator`, spellings);
    add(name, ($, e) => ranked(2 * level, seq($[`${name}_operator`], e)));
  }
  for (const [name, [level, spellings]] of Object.entries(POSTFIX)) {
    operator(`${name}_operator`, spellings);
    add(name, ($, e) => ranked(2 * level, seq(e, $[`${name}_operator`])));
  }
  for (const [name, [level, left, right]] of Object.entries(TERNARY)) {
    operator(`${name}_operator_left`, [left]);
    operator(`${name}_operator_right`, [right]);
    add(name, ($, e) => ranked.right(2 * level, seq(e, $[`${name}_operator_left`], e, $[`${name}_operator_right`], e)));
  }

  specialOperators(add, operator);

  // Lowest precedence, so that `\[And]` is never read as `\` followed by a bracket. ~keep
  tokens.backslash_operator = (_$) => token(prec(-1, "\\"));

  return {
    names,
    rules: {
      ...tokens,
      ...rules,
      _expr: ($) => choice($._atom, $.apply, $.part, ...names.map((name) => $[name])),
      _top: ($) =>
        choice(
          $._atom,
          alias($._apply_top, $.apply),
          alias($._part_top, $.part),
          ...names.map((name) => $[`${name}_top`]),
        ),
    },
  };
}

const OPERATORS = operators();

/** A bracketed, comma separated sequence; an element after a comma may be left out. */
const bracketed = ($, open, close) =>
  seq(open, optional(seq(choice($._expr, $._no_expression), repeat(seq(",", optional($._expr))))), close);

/** `head[...]` or `head[[...]]`. */
const application = ($, head, open, close) => ranked(1330, seq(head, bracketed($, open, close)));

module.exports = grammar({
  name: "wolfram",

  extras: ($) => [/\s/, /\\\r?\n/, $.comment],

  // The brackets are external so that the scanner knows whether a newline ends a top level expression and whether
  // `]]` closes a part or two applications. The last token is only valid during error recovery. ~keep
  externals: ($) => [
    $.comment,
    $._no_expression,
    $._newline,
    $._implicit_times,
    $._string_content,
    $.parenthesis_begin,
    $.parenthesis_end,
    $.apply_bracket_begin,
    $.apply_bracket_end,
    $.part_bracket_begin,
    $.part_bracket_end,
    $.list_bracket_begin,
    $.list_bracket_end,
    $.association_bracket_begin,
    $.association_bracket_end,
    $._integer_before_repeated,
    $._error_sentinel,
  ],

  conflicts: ($) => [
    [$.overscript_operator, $.overunderscript_operator_left],
    [$.underscript_operator, $.underoverscript_operator_left],
    [$.subscript_operator, $.subscript_power_operator_left],
    [$.tilde_operator_left, $.tilde_operator_right],
    [$.tag_set_operator_left, $.tag_set_delayed_operator_left, $.tag_unset_operator_left],
    [$.set_operator, $.tag_set_operator_right],
    [$.set_delayed_operator, $.tag_set_delayed_operator_right],
    [$.unset_operator, $.tag_unset_operator_right],
  ],

  rules: {
    source_file: ($) =>
      seq(optional($.shebang), repeat($._newline), repeat(seq($._top, repeat1($._newline))), optional($._top)),

    shebang: (_$) => token(prec(1, /#!.*/)),

    _atom: ($) =>
      choice(
        $._parenthesized_expr,
        $._symbol,
        $._named_pattern,
        $.blank,
        $.blank_sequence,
        // `____a` is `___` followed by `_a`. ~keep
        seq($.blank_null_sequence, optional(alias(token.immediate(new RustRegex(`_${HEAD}`)), $.blank))),
        $.slot,
        $.slot_sequence,
        $.out,
        $.string,
        $.number,
        // `0..` is the number `0` repeated, not `0.` followed by `.`. ~keep
        alias($._integer_before_repeated, $.number),
        $.list,
        $.association,
      ),

    _parenthesized_expr: ($) => seq($.parenthesis_begin, $._expr, $.parenthesis_end),

    // `x_`, `x__h`, `x___`: the blank must touch the name. ~keep
    _named_pattern: ($) =>
      seq(
        $._symbol,
        choice(
          alias(token.immediate(new RustRegex(`_${HEAD}`)), $.blank),
          alias(token.immediate(new RustRegex(`__${HEAD}`)), $.blank_sequence),
          alias(token.immediate(new RustRegex(`___${HEAD}`)), $.blank_null_sequence),
        ),
      ),

    list: ($) => bracketed($, $.list_bracket_begin, $.list_bracket_end),
    association: ($) => bracketed($, $.association_bracket_begin, $.association_bracket_end),
    apply: ($) => application($, $._expr, $.apply_bracket_begin, $.apply_bracket_end),
    _apply_top: ($) => application($, $._top, $.apply_bracket_begin, $.apply_bracket_end),
    part: ($) => application($, $._expr, $.part_bracket_begin, $.part_bracket_end),
    _part_top: ($) => application($, $._top, $.part_bracket_begin, $.part_bracket_end),

    _file: ($) => choice($.string, $.file_name),
    file_name: (_$) => /[A-Za-z0-9$`_./~][A-Za-z0-9$`_./~-]*/,

    ...OPERATORS.rules,

    _symbol: ($) => choice($.user_symbol, $.builtin_symbol),
    user_symbol: (_$) => token(new RustRegex(`${CONTEXT}${LETTER}${REST}`)),
    builtin_symbol: (_$) => token(new RustRegex(`${CONTEXT}${UPPER}${REST}`)),

    blank: (_$) => token(new RustRegex(`_${HEAD}`)),
    blank_sequence: (_$) => token(new RustRegex(`__${HEAD}`)),
    blank_null_sequence: (_$) => token(new RustRegex(`___${HEAD}`)),

    slot: (_$) => /#(?:[0-9]+|[A-Za-z$][A-Za-z0-9$]*|"[^"\\\n]*")?/,
    slot_sequence: (_$) => /##[0-9]*/,
    out: (_$) => /%(?:%*|[0-9]+)/,

    string: ($) =>
      seq(
        $.string_begin,
        repeat(choice($._string_content, $.string_char_escape, $.string_char_name_escape)),
        $.string_end,
      ),
    string_char_escape: (_$) => token.immediate(/\\(\r\n|\[[^A-Za-z"]|[^\[])/),
    string_char_name_escape: ($) => seq(token.immediate("\\["), $.string_char_name, "]"),
    string_char_name: (_$) => /[A-Za-z0-9]+/,
    string_begin: (_$) => '"',
    string_end: (_$) => '"',

    // https://wltools.github.io/LanguageSpec/Specification/Syntax/Number-representations/
    // Special character input forms are not supported. ~keep
    number: (_$) =>
      /((([2-9]|[1-2]\d|[3][0-5])\^\^(\w*\.\w+|\w+\.\w*|\w+))|(\d*\.\d+|\d+\.\d*|\d+))((``(\+|-)?(\d*\.\d+|\d+\.\d*|\d+))|(`((\+|-)?(\d*\.\d+|\d+\.\d*|\d+))?))?(\*\^(\+|-)?\d+)?/,
  },
});
