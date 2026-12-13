# ------------------------------------------------------------------------------
# DATABASE MODULE — Variables
# ------------------------------------------------------------------------------

variable "name_prefix" {
  description = "Prefix applied to every resource name in this module"
  type        = string
}

variable "kms_key_arn" {
  description = "ARN of the CMK used to encrypt storage, performance insights, and secrets"
  type        = string
}

# Networking
variable "vpc_id" {
  description = "VPC in which to create the database and rotation security groups"
  type        = string
}

variable "vpc_cidr_block" {
  description = "VPC CIDR block allowed to reach PostgreSQL"
  type        = string
}

variable "private_subnet_ids" {
  description = "Private subnets for the DB subnet group and the rotation Lambda"
  type        = list(string)
}

# Instance
variable "identifier" {
  description = "RDS instance identifier"
  type        = string
}

variable "engine" {
  description = "RDS engine type"
  type        = string
  default     = "postgres"
}

variable "engine_version" {
  description = "RDS engine version"
  type        = string
}

variable "instance_class" {
  description = "RDS instance class"
  type        = string
}

variable "allocated_storage" {
  description = "Allocated storage in GB. Autoscaling is capped at 4x this value."
  type        = number
  default     = 20
}

variable "database_name" {
  description = "Name of the initial database"
  type        = string
}

variable "multi_az" {
  description = "Enable Multi-AZ. Disable in cost-sensitive environments only."
  type        = bool
  default     = false
}

variable "backup_retention_period" {
  description = "Days of automated RDS snapshots retained by RDS itself. Distinct from the AWS Backup plan."
  type        = number
  default     = 7
}

# Credentials
variable "master_username" {
  description = "Master (admin) username"
  type        = string
  default     = "dba"
}

variable "app_username" {
  description = "Least-privilege application username used by the backend service"
  type        = string
  default     = "svc_backend"
}

variable "app_schema" {
  description = "Postgres schema appended to the application db_url. Prisma defaults to 'public' if omitted."
  type        = string
  default     = "aeon"
}

variable "secret_rotation_days" {
  description = "Number of days between automatic secret rotations"
  type        = number
  default     = 30
}

variable "tags" {
  description = "Common tags to apply to all resources"
  type        = map(string)
  default     = {}
}
