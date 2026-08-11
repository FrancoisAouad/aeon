# Read outputs from the network layer
data "terraform_remote_state" "network" {
  backend = "s3"
  config = {
    # bucket = "<POPULATED_AFTER_STATE_BOOTSTRAP>"
    # key    = "network.tfstate"
    # region = "us-east-1"

    # Placeholder for local dev testing before state bootstrap
    path = "${path.module}/../network/terraform.tfstate"
  }
}

# Read outputs from the data layer
data "terraform_remote_state" "data" {
  backend = "s3"
  config = {
    # bucket = "<POPULATED_AFTER_STATE_BOOTSTRAP>"
    # key    = "data.tfstate"
    # region = "us-east-1"

    # Placeholder for local dev testing before state bootstrap
    path = "${path.module}/../data/terraform.tfstate"
  }
}