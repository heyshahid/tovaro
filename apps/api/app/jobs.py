import logging
import time
from apscheduler.jobstores.sqlalchemy import SQLAlchemyJobStore
from apscheduler.schedulers.background import BackgroundScheduler
from app.db import DATABASE_URL

logger = logging.getLogger("acc.jobs")

JOB_HISTORY: list[dict] = []

jobstores = {"default": SQLAlchemyJobStore(url=DATABASE_URL)}
scheduler = BackgroundScheduler(jobstores=jobstores)


def run_idempotent_job(job_name: str, fn, max_retries: int = 3):
    for attempt in range(1, max_retries + 1):
        try:
            result = fn()
            JOB_HISTORY.append(
                {
                    "name": job_name,
                    "status": "success",
                    "last_result": str(result),
                    "failures": attempt - 1,
                }
            )
            return result
        except Exception as exc:
            logger.warning(
                "Job %s failed (attempt %d/%d): %s", job_name, attempt, max_retries, exc
            )
            if attempt == max_retries:
                JOB_HISTORY.append(
                    {
                        "name": job_name,
                        "status": "failed",
                        "last_result": str(exc),
                        "failures": attempt,
                    }
                )
            else:
                time.sleep(min(2**attempt, 8))
    return None


def list_scheduled_jobs() -> list[dict]:
    jobs = []
    for j in scheduler.get_jobs():
        jobs.append(
            {
                "id": j.id,
                "name": j.name,
                "next_run": j.next_run_time.isoformat() if j.next_run_time else None,
            }
        )
    return jobs
