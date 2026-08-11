# ------------------------------------------------------------------------------
# VARIABLES — Shared / Common
# ------------------------------------------------------------------------------

variable "domain_name" {
  description = "The primary domain name for the environment (e.g. dev.aeon.com)"
  type        = string
}

variable "alb_dns_name" {
  description = "The DNS name of the Application Load Balancer backing the CDN"
  type        = string
}

variable "tags" {
  description = "Common tags to apply to all resources"
  type        = map(string)
  default     = {}
}
