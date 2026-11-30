resource "aws_s3_bucket" "public_assets" {
  bucket = "codexa-public-assets"
  acl    = "public-read"
}

resource "aws_s3_bucket_public_access_block" "broken" {
  bucket            = aws_s3_bucket.public_assets.id
  block_public_acls = false
}
