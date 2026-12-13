# ------------------------------------------------------------------------------
# DEV — Data Layer
#
# This layer is the composition point: it owns the state file and wires the
# focused kms / database / backup modules together. No resources are declared
# here directly.
# ------------------------------------------------------------------------------

module "kms" {
  source = "../../../modules/kms"

  alias       = module.shared.kms_key_alias
  description = module.shared.kms_description
  tags        = module.shared.common_tags
}

module "database" {
  source = "../../../modules/database"

  name_prefix = module.shared.regional_prefix
  kms_key_arn = module.kms.key_arn
  tags        = module.shared.common_tags

  vpc_id             = data.terraform_remote_state.network.outputs.vpc_id
  vpc_cidr_block     = data.terraform_remote_state.network.outputs.vpc_cidr_block
  private_subnet_ids = data.terraform_remote_state.network.outputs.private_subnet_ids

  identifier        = module.shared.rds_identifier
  engine            = module.shared.rds_engine
  engine_version    = module.shared.rds_engine_version
  instance_class    = module.shared.rds_instance_class
  allocated_storage = 20
  database_name     = "aeon_backend"
  multi_az          = false # Dev is single-AZ to save costs

  secret_rotation_days = 30
}

module "backup" {
  source = "../../../modules/backup"

  name_prefix    = module.shared.regional_prefix
  kms_key_arn    = module.kms.key_arn
  retention_days = 7
  tags           = module.shared.common_tags

  protected_resource_arns = [module.database.instance_arn]

  # EBS volumes are created by the EBS CSI driver, not Terraform, so they are
  # swept in by tag. Set this tag on the StorageClass in the Helm chart.
  selection_tag = {
    key   = "aeon.io/backup"
    value = "daily"
  }
}
