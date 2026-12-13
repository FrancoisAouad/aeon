# ------------------------------------------------------------------------------
# BACKUP MODULE — Variables
# ------------------------------------------------------------------------------

variable "name_prefix" {
  description = "Prefix applied to every resource name in this module"
  type        = string
}

variable "kms_key_arn" {
  description = "ARN of the CMK used to encrypt recovery points in the vault"
  type        = string
}

variable "schedule" {
  description = "Cron expression for the backup rule"
  type        = string
  default     = "cron(0 3 * * ? *)" # Daily at 03:00 UTC
}

variable "retention_days" {
  description = "Number of days to retain recovery points"
  type        = number
  default     = 30
}

variable "protected_resource_arns" {
  description = "Resource ARNs to back up explicitly. Leave empty to skip ARN-based selection."
  type        = list(string)
  default     = []
}

variable "selection_tag" {
  description = <<-EOT
    Single tag used to select resources that Terraform does not manage directly,
    such as EBS volumes provisioned by the EBS CSI driver. Must be specific to
    those volumes — do not use a tag that appears in the project-wide common
    tags, or the plan will select every supported resource in the account.
    Set to null to skip tag-based selection.
  EOT
  type = object({
    key   = string
    value = string
  })
  default = null
}

variable "tags" {
  description = "Common tags to apply to all resources"
  type        = map(string)
  default     = {}
}
