# ------------------------------------------------------------------------------
# OUTPUTS
# ------------------------------------------------------------------------------

output "hosted_zone_id" {
  value = module.edge.hosted_zone_id
}

output "acm_certificate_arn" {
  value = module.edge.acm_certificate_arn
}

output "cloudfront_domain_name" {
  value = module.edge.cloudfront_domain_name
}

output "waf_web_acl_arn" {
  value = module.edge.waf_web_acl_arn
}
