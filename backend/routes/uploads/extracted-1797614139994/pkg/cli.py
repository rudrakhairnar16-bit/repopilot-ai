"""CLI entry point for the calculator."""

import sys
from pkg.formatter import format_sum, format_product


def main(argv: list[str] | None = None) -> int:
    argv = argv or sys.argv[1:]
    if not argv:
        print("usage: calc <op> <a> <b>")
        return 1
    op, a, b = argv[0], float(argv[1]), float(argv[2])
    if op == "add":
        print(format_sum(a, b))
    elif op == "mul":
        print(format_product(a, b))
    else:
        print(f"unknown op: {op}")
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
