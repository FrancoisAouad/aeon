variable "env" {
  description = "The deployment environment. Must be one of: dev, staging, prod."
  type        = string
  validation {
    condition     = contains(["dev", "staging", "prod"], var.env)
    error_message = "The env variable must be 'dev', 'staging', or 'prod'."
  }
}

variable "project_name" {
  description = "The project name used for resource naming."
  type        = string
  default     = "aeon"
  validation {
    condition     = can(regex("^[a-z0-9-]+$", var.project_name))
    error_message = "Project name must be lowercase, numbers, and hyphens only."
  }
}

variable "owner" {
  description = "The team responsible for the resource (e.g., 'cloudops', 'backend')."
  type        = string
  default     = "cloudops"
}

variable "extra_tags" {
  description = "Additional tags to merge into the common tags."
  type        = map(string)
  default     = {}
}