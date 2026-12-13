module "shared" {
  source       = "../../../shared"
  env          = var.env
  project_name = var.project_name
  extra_tags   = var.extra_tags
}
