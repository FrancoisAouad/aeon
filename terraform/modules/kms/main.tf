# ------------------------------------------------------------------------------
# KMS MODULE — Customer Managed Key
#
# Deliberately small. The CMK is a primitive shared by several consumers (RDS
# storage, Secrets Manager payloads, the backup vault, and EBS volumes in the
# `eks` layer via remote state), so it is owned by one module rather than
# redeclared in every environment.
# ------------------------------------------------------------------------------

resource "aws_kms_key" "main" {
  description             = var.description
  deletion_window_in_days = var.deletion_window_in_days
  enable_key_rotation     = true
  tags                    = var.tags
}

resource "aws_kms_alias" "main" {
  name          = var.alias
  target_key_id = aws_kms_key.main.key_id
}
