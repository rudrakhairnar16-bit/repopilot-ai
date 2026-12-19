"""Formatter helpers built on math_utils."""

from pkg.math_utils import add, multiply


def format_sum(a: float, b: float) -> str:
    return f"{a} + {b} = {add(a, b)}"


def format_product(a: float, b: float) -> str:
    return f"{a} * {b} = {multiply(a, b)}"
