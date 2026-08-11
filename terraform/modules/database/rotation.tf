# ------------------------------------------------------------------------------
# SECRET ROTATION — Rotates the master and app passwords with zero downtime.
#
# Deployed from AWS's own Serverless Application Repository app rather than a
# hand-maintained function, so there is no Lambda source or zip for this repo
# to build, vendor, or keep patched.
# ------------------------------------------------------------------------------

data "aws_region" "current" {}

data "aws_serverlessapplicationrepository_application" "rotation" {
  application_id = "arn:aws:serverlessrepo:${data.aws_region.current.name}:297356227824:applications/SecretsManagerRDSPostgreSQLRotationSingleUser"
}

resource "aws_security_group" "rotation" {
  name        = "${var.name_prefix}-secret-rotation-lambda-sg"
  description = "Security group for the RDS secret rotation Lambda"
  vpc_id      = var.vpc_id

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = var.tags
}

resource "aws_serverlessapplicationrepository_cloudformation_stack" "rotation" {
  name             = "${var.name_prefix}-rds-rotation"
  application_id   = data.aws_serverlessapplicationrepository_application.rotation.application_id
  semantic_version = data.aws_serverlessapplicationrepository_application.rotation.semantic_version
  capabilities     = ["CAPABILITY_IAM", "CAPABILITY_RESOURCE_POLICY"]

  parameters = {
    endpoint            = "https://secretsmanager.${data.aws_region.current.name}.amazonaws.com"
    functionName        = "${var.name_prefix}-rds-rotation"
    vpcSecurityGroupIds = aws_security_group.rotation.id
    vpcSubnetIds        = join(",", var.private_subnet_ids)
  }
}

# The SAR app's generated execution role ships with a generic Secrets Manager
# policy — it cannot know about our CMK at publish time, so grant it explicitly.
data "aws_lambda_function" "rotation" {
  function_name = "${var.name_prefix}-rds-rotation"
  depends_on    = [aws_serverlessapplicationrepository_cloudformation_stack.rotation]
}

resource "aws_iam_role_policy" "rotation_kms" {
  name = "${var.name_prefix}-rds-rotation-kms-policy"
  role = regex("[^/]+$", data.aws_lambda_function.rotation.role)

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect = "Allow"
      Action = [
        "kms:Decrypt",
        "kms:DescribeKey",
        "kms:GenerateDataKey",
      ]
      Resource = var.kms_key_arn
    }]
  })
}
