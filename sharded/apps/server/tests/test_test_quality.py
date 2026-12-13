"""Checks on the test suite itself (R14, README "Test quality").

Every test function must:

- contain no logic (``if``, ``for``, ``while``, ``try``, ``match``): variations
  go in ``@pytest.mark.parametrize``, so each case passes or fails on its own;
- check something: an ``assert``, or ``with pytest.raises(...)`` /
  ``pytest.warns(...)``. A test that only runs code proves nothing.
"""

import ast
from collections.abc import Iterator
from pathlib import Path

import pytest

TESTS_DIR = Path(__file__).parent

LOGIC_NODES: dict[type[ast.stmt], str] = {
    ast.If: "if",
    ast.For: "for",
    ast.AsyncFor: "async for",
    ast.While: "while",
    ast.Try: "try",
    ast.TryStar: "try",
    ast.Match: "match",
}
CHECKING_CONTEXTS = {"raises", "warns"}  # pytest.raises / pytest.warns


def iter_test_functions(
    tree: ast.Module,
) -> Iterator[ast.FunctionDef | ast.AsyncFunctionDef]:
    """Top-level ``test_*`` functions and ``test_*`` methods of ``Test*`` classes."""
    for node in tree.body:
        if isinstance(node, ast.ClassDef) and node.name.startswith("Test"):
            yield from iter_test_functions(ast.Module(body=node.body, type_ignores=[]))
        elif isinstance(node, ast.FunctionDef | ast.AsyncFunctionDef) and node.name.startswith(
            "test_"
        ):
            yield node


def is_checking_context(item: ast.withitem) -> bool:
    call = item.context_expr
    return (
        isinstance(call, ast.Call)
        and isinstance(call.func, ast.Attribute)
        and call.func.attr in CHECKING_CONTEXTS
    )


def problems_in(function: ast.FunctionDef | ast.AsyncFunctionDef) -> list[str]:
    nodes = [node for statement in function.body for node in ast.walk(statement)]
    problems = [
        f"uses `{LOGIC_NODES[type(node)]}` on line {node.lineno}"
        for node in nodes
        if isinstance(node, ast.stmt) and type(node) in LOGIC_NODES
    ]
    checks = any(
        isinstance(node, ast.Assert)
        or (isinstance(node, ast.With) and any(is_checking_context(i) for i in node.items))
        for node in nodes
    )
    if not checks:
        problems.append("has no assert, pytest.raises or pytest.warns")
    return problems


def violations(source: str, path: str = "<test>") -> list[str]:
    return [
        f"{path}::{function.name} {problem}"
        for function in iter_test_functions(ast.parse(source))
        for problem in problems_in(function)
    ]


def suite_violations() -> list[str]:
    return [
        violation
        for path in sorted(TESTS_DIR.rglob("test_*.py"))
        for violation in violations(path.read_text(), str(path.relative_to(TESTS_DIR)))
    ]


def test_suite_follows_the_test_quality_rules() -> None:
    assert suite_violations() == []


# --- The checker itself ----------------------------------------------


@pytest.mark.parametrize(
    ("source", "expected"),
    [
        ("def test_a():\n    x = 1\n    assert x == 1\n", []),
        ("def test_a():\n    with pytest.raises(ValueError):\n        f()\n", []),
        ("def test_a():\n    with pytest.warns(UserWarning):\n        f()\n", []),
        ("def helper():\n    for x in y:\n        pass\n", []),
        (
            "def test_a():\n    f()\n",
            ["<test>::test_a has no assert, pytest.raises or pytest.warns"],
        ),
        (
            "def test_a():\n    with open('f'):\n        f()\n",
            ["<test>::test_a has no assert, pytest.raises or pytest.warns"],
        ),
        (
            "def test_a():\n    if x:\n        assert x\n",
            ["<test>::test_a uses `if` on line 2"],
        ),
        (
            "def test_a():\n    for x in y:\n        assert x\n",
            ["<test>::test_a uses `for` on line 2"],
        ),
        (
            "def test_a():\n    while x:\n        assert x\n",
            ["<test>::test_a uses `while` on line 2"],
        ),
        (
            "def test_a():\n    try:\n        assert x\n    except E:\n        pass\n",
            ["<test>::test_a uses `try` on line 2"],
        ),
        (
            "def test_a():\n    match x:\n        case _:\n            assert x\n",
            ["<test>::test_a uses `match` on line 2"],
        ),
        (
            "async def test_a():\n    async for x in y:\n        assert x\n",
            ["<test>::test_a uses `async for` on line 2"],
        ),
        (
            "class TestThing:\n    def test_a(self):\n        f()\n",
            ["<test>::test_a has no assert, pytest.raises or pytest.warns"],
        ),
        ("class Helper:\n    def test_a(self):\n        f()\n", []),
    ],
)
def test_checker_reports(source: str, expected: list[str]) -> None:
    assert violations(source) == expected
