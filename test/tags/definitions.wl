limit = 10;
(* <- definition.variable *)

square[x_] := x^2;
(* <- definition.function *)

half[x_] = x / 2;
(* <- definition.function *)

root[x_] /; x >= 0 := Sqrt[x];
(* <- definition.function *)

lazy := square[2];
(* <- definition.variable *)

first = 1; second = 2
(* <- definition.variable *)
(*         ^ definition.variable *)

last[x_] := x
(* <- definition.function *)
