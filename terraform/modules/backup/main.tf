# ------------------------------------------------------------------------------
# BACKUP MODULE — Centralized vault and daily plan.
#
# Kept separate from `database` because its scope is cross-layer: it protects
# the RDS instance from the `data` layer *and* the EBS volumes that the EBS CSI
# driver provisions for workloads in the `eks` layer. Resources are selected
# either explicitly by ARN or by tag.
# ------------------------------------------------------------------------------

resource "aws_backup_vault" "main" {
  name        = "${var.name_prefix}-backup-vault"
  kms_key_arn = var.kms_key_arn
  tags        = var.tags
}

resource "aws_backup_plan" "main" {
  name = "${var.name_prefix}-backup-plan"

  rule {
    rule_name         = "daily-backup"
    target_vault_name = aws_backup_vault.main.name
    schedule          = var.schedule

    lifecycle {
      delete_after = var.retention_days
    }
  }

  tags = var.tags
}

resource "aws_iam_role" "backup" {
  name = "${var.name_prefix}-backup-role"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Action = "sts:AssumeRole"
      Effect = "Allow"
      Principal = {
        Service = "backup.amazonaws.com"
      }
    }]
  })

  tags = var.tags
}

resource "aws_iam_role_policy_attachment" "backup" {
  role       = aws_iam_role.backup.name
  policy_arn = "arn:${data.aws_partition.current.partition}:iam::aws:policy/service-role/AWSBackupServiceRolePolicyForBackup"
}

resource "aws_iam_role_policy_attachment" "restore" {
  role       = aws_iam_role.backup.name
  policy_arn = "arn:${data.aws_partition.current.partition}:iam::aws:policy/service-role/AWSBackupServiceRolePolicyForRestores"
}

data "aws_partition" "current" {}

# Explicitly enumerated resources (e.g. the RDS instance ARN).
resource "aws_backup_selection" "by_arn" {
  count = length(var.protected_resource_arns) > 0 ? 1 : 0

  name         = "${var.name_prefix}-arn-backup"
  iam_role_arn = aws_iam_role.backup.arn
  plan_id      = aws_backup_plan.main.id
  resources    = var.protected_resource_arns
}

# Tag-based selection, used to sweep in EBS volumes created outside Terraform by
# the EBS CSI driver. The tag must be specific enough to match only those
# volumes — a tag present in `common_tags` would match the whole account.
resource "aws_backup_selection" "by_tag" {
  count = var.selection_tag == null ? 0 : 1

  name         = "${var.name_prefix}-tag-backup"
  iam_role_arn = aws_iam_role.backup.arn
  plan_id      = aws_backup_plan.main.id

  selection_tag {
    type  = "STRINGEQUALS"
    key   = var.selection_tag.key
    value = var.selection_tag.value
  }
}
