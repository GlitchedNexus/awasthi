"""Tests for core/validators.py."""

import re

import pytest
from django.core.exceptions import ValidationError

from core.validators import DNS_LABEL_PATTERN, validate_dns_label


@pytest.mark.parametrize("value", ["a", "team-1", "9lives", "a-b-c"])
def test_dns_label_pattern_accepts_kubernetes_names(value: str) -> None:
    # The validator and the database constraints both use this pattern.
    assert re.fullmatch(DNS_LABEL_PATTERN, value)


@pytest.mark.parametrize(
    "value", ["", "Team", "-lead", "trail-", "under_score", "dot.ted", "sp ace"]
)
def test_dns_label_rejects_other_names(value: str) -> None:
    with pytest.raises(ValidationError, match="Use lowercase letters, digits and hyphens") as info:
        validate_dns_label(value)

    assert info.value.code == "invalid_dns_label"
