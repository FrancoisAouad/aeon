# ------------------------------------------------------------------------------
# KMS MODULE — Variables
# ------------------------------------------------------------------------------

variable "alias" {
  description = "Alias for the key, including the 'alias/' prefix"
  type        = string
}

variable "description" {
  description = "Human-readable description of the key's purpose"
  type        = string
}

variable "deletion_window_in_days" {
  description = "Waiting period before the key is deleted after destruction"
  type        = number
  default     = 30
}

variable "tags" {
  description = "Common tags to apply to all resources"
  type        = map(string)
  default     = {}
}
