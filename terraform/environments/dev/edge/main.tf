# ------------------------------------------------------------------------------
# DEV — Edge Layer
# ------------------------------------------------------------------------------

module "edge" {
  source = "../../../modules/edge"
  providers = {
    aws           = aws
    aws.us_east_1 = aws.us_east_1
  }

  domain_name  = var.domain_name
  alb_dns_name = var.alb_dns_name
  tags         = module.shared.common_tags
}
