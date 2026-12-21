FROM python:3.13-slim
WORKDIR /srv
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt && useradd --create-home tovaro
COPY alembic.ini .
COPY alembic alembic
COPY app app
USER tovaro
CMD ["uvicorn","app.main:app","--host","0.0.0.0","--port","8000","--no-access-log"]
