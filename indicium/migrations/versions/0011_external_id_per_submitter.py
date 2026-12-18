"""A request's external id is unique per submitter, not across all of them.

Two systems that both number their requests REQ-1001 each get their own case. The submitter is the
practice, for its people and for requests loaded on its behalf; otherwise whoever sent the request
(an API key or a reviewer).

Revision ID: 0011
Revises: 0010
"""

from alembic import op

revision = "0011"
down_revision = "0010"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("""
    alter table app.cases add column submitter text not null
        generated always as (coalesce('org:' || organization_id::text, created_by)) stored;
    alter table app.cases drop constraint cases_external_id_key;
    alter table app.cases add constraint cases_external_id_per_submitter
        unique (submitter, external_id);
    """)


def downgrade() -> None:
    raise NotImplementedError("Roll forward with a new migration instead.")
