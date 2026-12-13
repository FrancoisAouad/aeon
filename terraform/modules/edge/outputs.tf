# ------------------------------------------------------------------------------
# EDGE MODULE — Outputs
# ------------------------------------------------------------------------------

output "hosted_zone_id" {
  value = aws_route53_zone.main.zone_id
}

output "acm_certificate_arn" {
  value = aws_acm_certificate_validation.main.certificate_arn
}

output "cloudfront_domain_name" {
  value = aws_cloudfront_distribution.main.domain_name
}

output "waf_web_acl_arn" {
  value = aws_wafv2_web_acl.main.arn
}
