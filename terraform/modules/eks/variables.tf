# ------------------------------------------------------------------------------
# EKS MODULE — Variables
# ------------------------------------------------------------------------------

# Shared / common (used across multiple resources in this module)
variable "vpc_id" {
  description = "VPC ID where the EKS cluster will be deployed"
  type        = string
}

variable "private_subnet_ids" {
  description = "Private subnet IDs for the EKS control plane and worker nodes"
  type        = list(string)
}

variable "kms_key_arn" {
  description = "ARN of the Customer Managed Key (CMK) used for EBS encryption"
  type        = string
}

variable "tags" {
  description = "Common tags to apply to all resources"
  type        = map(string)
  default     = {}
}

# Cluster and node groups
variable "cluster_name" {
  description = "Name of the EKS cluster"
  type        = string
}

variable "cluster_version" {
  description = "Kubernetes version for the EKS cluster"
  type        = string
  default     = "1.30"
}

variable "node_group_name" {
  description = "Name of the managed node group"
  type        = string
}

variable "node_instance_type" {
  description = "EC2 instance type for the EKS nodes (e.g. t3.large)"
  type        = string
}

variable "node_desired_size" {
  description = "Desired number of worker nodes"
  type        = number
}

variable "node_min_size" {
  description = "Minimum number of worker nodes"
  type        = number
}

variable "node_max_size" {
  description = "Maximum number of worker nodes"
  type        = number
}

variable "node_max_instance_lifetime" {
  description = "Maximum lifetime in seconds for nodes in the ASG (enforces recycling)"
  type        = number
  default     = 1209600 # 14 days
}
