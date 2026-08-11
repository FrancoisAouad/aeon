# ------------------------------------------------------------------------------
# DEV — EKS Layer
# ------------------------------------------------------------------------------

module "eks" {
  source = "../../../modules/eks"

  cluster_name    = module.shared.eks_cluster_name
  cluster_version = "1.30"

  tags = module.shared.common_tags

  # Network configuration (from remote state)
  vpc_id             = data.terraform_remote_state.network.outputs.vpc_id
  private_subnet_ids = data.terraform_remote_state.network.outputs.private_subnet_ids

  # KMS configuration (from remote state, used for EBS CSI)
  kms_key_arn = data.terraform_remote_state.data.outputs.kms_key_arn

  # Node group configuration
  node_group_name            = module.shared.eks_node_group_name
  node_instance_type         = module.shared.eks_node_instance_type
  node_desired_size          = module.shared.eks_node_desired_size
  node_min_size              = module.shared.eks_node_min_size
  node_max_size              = module.shared.eks_node_max_size
  node_max_instance_lifetime = module.shared.eks_node_max_instance_lifetime
}
