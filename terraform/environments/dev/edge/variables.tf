# ------------------------------------------------------------------------------
# DEV — Edge Layer Variables
# ------------------------------------------------------------------------------

variable "domain_name" {
  description = "The primary domain name for the dev environment (e.g. dev.aeon.com)."
  type        = string
}

variable "alb_dns_name" {
  description = <<-EOT
    DNS name of the Application Load Balancer that fronts the cluster ingress.
    Terraform does not create this ALB - the AWS Load Balancer Controller
    provisions it from the `eks` layer's Helm-deployed Ingress resources. Run
    `kubectl get ingress -n <namespace>` after the first Helm install and pass
    its address here before applying this layer.
  EOT
  type        = string
}
