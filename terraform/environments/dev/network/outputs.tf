# ------------------------------------------------------------------------------
# OUTPUTS — Consumed by the data and eks layers via terraform_remote_state
# ------------------------------------------------------------------------------

output "vpc_id" {
  value = module.network.vpc_id
}

output "private_subnet_ids" {
  value = module.network.private_subnet_ids
}

output "public_subnet_ids" {
  value = module.network.public_subnet_ids
}

output "vpc_cidr_block" {
  value = module.network.vpc_cidr_block
}
