# ------------------------------------------------------------------------------
# DEV — Network Layer
# ------------------------------------------------------------------------------

module "network" {
  source = "../../../modules/network"

  vpc_name         = module.shared.vpc_name
  vpc_cidr         = module.shared.vpc_cidr_block
  eks_cluster_name = module.shared.eks_cluster_name
  tags             = module.shared.common_tags

  azs = [
    "us-east-1a",
    "us-east-1b",
    "us-east-1c",
  ]

  private_subnets = [
    "10.0.1.0/24",
    "10.0.2.0/24",
    "10.0.3.0/24",
  ]

  public_subnets = [
    "10.0.101.0/24",
    "10.0.102.0/24",
    "10.0.103.0/24",
  ]
}
