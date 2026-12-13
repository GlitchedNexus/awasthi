"""Validators shared by several apps."""

from django.core.validators import RegexValidator

# A Kubernetes name (RFC 1123 label): lowercase letters, digits and "-", starting
# and ending with a letter or digit, at most 63 characters. Identifiers that may
# become namespaces or labels in the cluster use this format.
DNS_LABEL_MAX_LENGTH = 63
DNS_LABEL_PATTERN = r"^[a-z0-9]([-a-z0-9]*[a-z0-9])?$"

validate_dns_label = RegexValidator(
    DNS_LABEL_PATTERN,
    message=(
        "Use lowercase letters, digits and hyphens, starting and ending with a letter or digit."
    ),
    code="invalid_dns_label",
)
