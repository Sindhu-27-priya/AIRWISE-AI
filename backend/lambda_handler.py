
from mangum import Mangum
from main import app

# AWS Lambda entry point for AIRWISE AI
handler = Mangum(app)
