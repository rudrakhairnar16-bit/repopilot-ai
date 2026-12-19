"""Existing tests for the calculator (associated tests for P1)."""

from pkg.math_utils import add, subtract, multiply, divide


def test_add():
    assert add(1, 2) == 3


def test_subtract():
    assert subtract(5, 3) == 2


def test_multiply():
    assert multiply(2, 3) == 6


def test_divide():
    assert divide(6, 3) == 2


def test_divide_by_zero():
    try:
        divide(1, 0)
    except ValueError:
        pass
    else:
        raise AssertionError("expected ValueError")
