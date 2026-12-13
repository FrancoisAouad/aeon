variable "project_name" {
  description = "The name of the project"
  type        = string
  default     = "aeon"
}

variable "env" {
  description = "The environment name"
  type        = string
  default     = "dev"
}

variable "owner" {
  description = "Owner of the resources"
  type        = string
  default     = "platform-team"
}

variable "extra_tags" {
  description = "Additional tags to apply to resources"
  type        = map(string)
  default     = {}
}
