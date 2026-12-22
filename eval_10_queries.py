import os

import requests

API_URL = os.getenv("API_URL", "http://127.0.0.1:8000/ask")

TEST_CASES = [
    ("What is the minimum attendance needed for course promotion and to write the semester-end exam?", [12]),
    ("I have 78% attendance because of a medical emergency. Can I write the semester-end exam, what must I do, and will I get attendance marks?", [12]),
    ("In the College of Engineering, how are marks split between Semester-In and Semester-End evaluation, and what is needed to pass?", [13]),
    ("Under absolute grading, what letter grade and grade point does 72% get? When can relative grading be used?", [16]),
    ("What are the conditions for First Class with Distinction, and does taking a supplementary exam affect it?", [11, 18]),
    ("Who is eligible for a betterment exam, and how does it affect an Honors degree?", [17]),
    ("What is the maximum number of credits I can register for in a regular semester and in the summer term?", [6, 7, 29]),
    ("What is the difference between a Minor degree and a Double Major in additional credits required?", [5]),
    ("What are the penalties for copying from unauthorised material and for impersonation in an examination?", [21, 22]),
    ("Can I change my branch? Who is eligible, and from which semester does the change take effect?", [10, 11]),
]

OUT_OF_SCOPE = [
    "What is the annual hostel fee for AC rooms at KLH?",
    "When is the next cricket tournament on campus?",
]


def run():
    print("=== 10 OFFICIAL TEST QUERIES ===")
    for i, (query, expected_pages) in enumerate(TEST_CASES, start=1):
        res = requests.post(API_URL, json={"question": query, "top_k": 5}, timeout=30).json()
        pages = [c["page"] for c in res.get("citations", [])]
        hit = any(p in pages for p in expected_pages)
        status = "PASS" if (res.get("grounded") and hit) else "CHECK"
        print(f"[{status}] Q{i}: retrieved pages={pages} expected_any={expected_pages}")

    print("\n=== OUT-OF-SCOPE CHECKS ===")
    for q in OUT_OF_SCOPE:
        res = requests.post(API_URL, json={"question": q, "top_k": 5}, timeout=30).json()
        status = "PASS" if not res.get("grounded") else "CHECK"
        print(f"[{status}] '{q}' -> grounded={res.get('grounded')} | {res.get('answer')}")


if __name__ == "__main__":
    run()