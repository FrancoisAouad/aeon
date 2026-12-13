# ------------------------------------------------------------------------------
# SECRETS MANAGER — Master and application credentials as JSON payloads.
# ------------------------------------------------------------------------------

# Master credentials (admin)
resource "aws_secretsmanager_secret" "master" {
  name        = "${var.name_prefix}/rds/master"
  description = "RDS master credentials"
  kms_key_id  = var.kms_key_arn
  tags        = var.tags
}

resource "aws_secretsmanager_secret_version" "master" {
  secret_id = aws_secretsmanager_secret.master.id
  secret_string = jsonencode({
    engine   = var.engine
    host     = aws_db_instance.main.address
    port     = aws_db_instance.main.port
    dbname   = var.database_name
    username = aws_db_instance.main.username
    password = random_password.master.result
  })
}

resource "aws_secretsmanager_secret_rotation" "master" {
  secret_id           = aws_secretsmanager_secret.master.id
  rotation_lambda_arn = aws_serverlessapplicationrepository_cloudformation_stack.rotation.outputs["RotationLambdaARN"]
  rotation_rules {
    automatically_after_days = var.secret_rotation_days
  }
}

# Application credentials (svc_backend)
resource "aws_secretsmanager_secret" "app" {
  name        = "${var.name_prefix}/rds/${var.app_username}"
  description = "RDS application credentials for ${var.app_username}"
  kms_key_id  = var.kms_key_arn
  tags        = var.tags
}

resource "aws_secretsmanager_secret_version" "app" {
  secret_id = aws_secretsmanager_secret.app.id
  secret_string = jsonencode({
    engine   = var.engine
    host     = aws_db_instance.main.address
    port     = aws_db_instance.main.port
    dbname   = var.database_name
    username = var.app_username
    password = random_password.app.result
    db_url   = "postgresql://${var.app_username}:${random_password.app.result}@${aws_db_instance.main.address}:${aws_db_instance.main.port}/${var.database_name}?schema=${var.app_schema}"
  })
}

resource "aws_secretsmanager_secret_rotation" "app" {
  secret_id           = aws_secretsmanager_secret.app.id
  rotation_lambda_arn = aws_serverlessapplicationrepository_cloudformation_stack.rotation.outputs["RotationLambdaARN"]
  rotation_rules {
    automatically_after_days = var.secret_rotation_days
  }
}
