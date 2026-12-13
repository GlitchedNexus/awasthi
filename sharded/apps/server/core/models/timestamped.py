from django.db import models


class TimeStampedModel(models.Model):
    """Abstract base that records when a row was created and last saved.

    ``updated_at`` changes on ``save()`` only: ``QuerySet.update()`` doesn't
    touch it, so set it yourself there if it matters.
    """

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True
