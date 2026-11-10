# Scheduled Exam & Exam Attempt API Documentation

Base URL: `http://localhost:5000/api` (or `/api`)

All responses follow the standard envelope:
```json
{
  "statusCode": 200,
  "success": true,
  "message": "...",
  "meta": { "page": 1, "limit": 10, "total": 25, "totalPage": 3 }, // Present on paginated endpoints
  "data": { ... }
}
```

---

## 1. Get All Scheduled Exams (Exam List & Filtering)
Fetch list of scheduled exams for students and guests. Status and progress are computed dynamically in real-time.

- **Method:** `GET`
- **Endpoint:** `/scheduled-exams`
- **Access:** Public / Optional Auth (Passing `Bearer <token>` allows viewing personalized state; non-admins only see published exams).
- **Query Parameters:**
  - `page` (optional, default `1`): Page number
  - `limit` (optional, default `10`, max `100`): Items per page
  - `searchTerm` (optional): Filter by exam title or subject
  - `classLevel` (optional): Filter by class, e.g. `11`, `Class 11`, `9,10`
  - `subject` (optional): Filter by subject name, e.g. `Physics`, `ICT`
  - `status` (optional, default `all`): `all` | `upcoming` | `live` | `ongoing` | `ended` | `anytime`
  - `sortBy` (optional, default `createdAt`): `createdAt` | `startTime` | `title` | `durationMinutes`
  - `sortOrder` (optional, default `desc`): `asc` | `desc`

### Example Request:
```http
GET /api/scheduled-exams?status=live&classLevel=11&page=1&limit=10 HTTP/1.1
Authorization: Bearer <OPTIONAL_STUDENT_TOKEN>
```

### Response (`200 OK`):
```json
{
  "statusCode": 200,
  "success": true,
  "message": "Scheduled exams retrieved successfully",
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 1,
    "totalPage": 1
  },
  "data": [
    {
      "id": "c7a8b9d0-1234-5678-9101-abcdef123456",
      "title": "Ch 01: Exam-01 (HSC)",
      "subject": "Information and Communication Technology",
      "classLevel": "Class 11",
      "type": "Mcq",
      "durationMinutes": 20,
      "status": "Ongoing",
      "progressPercent": 45,
      "startTime": "2026-11-09T08:00:00.000Z",
      "endTime": "2026-11-09T10:00:00.000Z",
      "isPublished": true,
      "totalQuestions": 20,
      "totalRegistrations": 42,
      "createdAt": "2026-11-08T15:00:00.000Z"
    }
  ]
}
```

---

## 2. Get Single Scheduled Exam Details (UI Overview & Questions)
Designed directly for the Exam Details Page. Includes banner, rules, about section, session status, student attempt status, and anti-cheating masked questions.

- **Method:** `GET`
- **Endpoint:** `/scheduled-exams/:id`
- **Access:** Public / Optional Auth (Passing `Bearer <token>` returns student-specific `studentStatus`).
- **Path Parameter:**
  - `id`: Scheduled exam set UUID

### Example Request:
```http
GET /api/scheduled-exams/c7a8b9d0-1234-5678-9101-abcdef123456 HTTP/1.1
Authorization: Bearer <STUDENT_TOKEN>
```

### Response (`200 OK`):
```json
{
  "statusCode": 200,
  "success": true,
  "message": "Scheduled exam retrieved successfully",
  "data": {
    "id": "c7a8b9d0-1234-5678-9101-abcdef123456",
    "title": "Ch 01: Exam-01 (HSC)",
    "subtitle": "Official curriculum-aligned model test. Questions are anti-cheating randomized.",
    "subject": "Information and Communication Technology",
    "chapter": "তথ্য ও যোগাযোগ প্রযুক্তি : বিশ্ব ও বাংলাদেশ প্রেক্ষিত",
    "classLevel": "Class 11",
    "durationMinutes": 20,
    "totalMarks": 20,
    "totalQuestions": 20,
    "type": "Mcq",
    "status": "Active / Anytime",
    "startTime": null,
    "endTime": null,
    "isPublished": true,
    "totalRegistrations": 12,
    "examRules": [
      {
        "title": "Multiple Attempts",
        "description": "You can take this exam multiple times for practice"
      },
      {
        "title": "Public",
        "description": "Open for all enrolled students"
      },
      {
        "title": "Anytime Access",
        "description": "No strict time boundary, attend whenever you are prepared"
      }
    ],
    "aboutExam": {
      "chapter": "তথ্য ও যোগাযোগ প্রযুক্তি : বিশ্ব ও বাংলাদেশ প্রেক্ষিত",
      "examType": "এমসিকিউ",
      "formatInstructions": [
        "মোট 20টি এমসিকিউ প্রশ্ন থাকবে।",
        "প্রতিটি প্রশ্নে ৪টি বিকল্প উত্তর থাকবে, যার মধ্যে একটি সঠিক উত্তর চিহ্নিত করতে হবে।"
      ]
    },
    "sessionWindow": {
      "status": "Active / Anytime",
      "questions": "20 Questions",
      "duration": "20 Minutes",
      "startTime": null,
      "endTime": null
    },
    "studentStatus": {
      "isRegistered": true,
      "registeredAt": "2026-11-09T06:00:00.000Z",
      "hasAttempted": false,
      "isSubmitted": false,
      "score": null,
      "attemptId": null,
      "canStart": true
    },
    "questions": [
      {
        "questionOrder": 1,
        "id": "q-uuid-1",
        "question": "বিশ্বগ্রাম ধারণার প্রবক্তা কে?",
        "options": {
          "A": "মার্শাল ম্যাকলুহান",
          "B": "টিম বার্নার্স লি",
          "C": "বিল গেটস",
          "D": "স্টিভ জবস"
        },
        "chapter": "তথ্য ও যোগাযোগ প্রযুক্তি : বিশ্ব ও বাংলাদেশ প্রেক্ষিত"
      }
    ]
  }
}
```
> **Security Note:** While the exam is live/active, `correctOption` and `explanation` are withheld from students to prevent cheating. They unlock after submission or once the exam window closes.

---

## 3. Register for a Scheduled Exam
Allows an authenticated student to book or register for an upcoming or live exam.

- **Method:** `POST`
- **Endpoint:** `/scheduled-exams/:id/register`
- **Access:** Student Only (`Bearer <STUDENT_TOKEN>`)
- **Path Parameter:**
  - `id`: Scheduled exam set UUID
- **Request Body:** None

### Response (`200 OK`):
```json
{
  "statusCode": 200,
  "success": true,
  "message": "Successfully registered for scheduled exam",
  "data": {
    "isRegistered": true,
    "message": "Successfully registered for scheduled exam",
    "registeredAt": "2026-11-09T08:30:00.000Z"
  }
}
```
*(If already registered, it returns `isRegistered: true` with `"You are already registered for this exam"` without error).*

---

## 4. Get Single Exam Leaderboard (Rankings & My Rank)
High-performance database-level ranking for a specific scheduled exam with tie-breaking: `Score DESC` $\to$ `Time Taken ASC` $\to$ `Submission Time ASC`.

- **Method:** `GET`
- **Endpoint:** `/scheduled-exams/:id/leaderboard`
- **Access:** Public / Optional Auth (Passing `Bearer <token>` returns student's `myRank`).
- **Path Parameter:**
  - `id`: Scheduled exam set UUID
- **Query Parameters:**
  - `page` (optional, default `1`): Page number
  - `limit` (optional, default `20`, max `100`): Top entries per page

---

## 5. Get Discover Exams Global Leaderboard (Nationwide Merit List)
Dedicated API for the **Discover Exams $\to$ Leaderboard tab**. Provides both the top pinned student summary card (`myStats`) and the Merit List table (`meritList`), with zero client-side calculation needed.

- **Method:** `GET`
- **Endpoint:** `/scheduled-exams/leaderboard/global`
- **Access:** Public / Optional Auth (Passing `Bearer <STUDENT_TOKEN>` returns `myStats` for the logged-in student).
- **Query Parameters:**
  - `classLevel` (optional, e.g. `10` or `11`): Filter by class level
  - `subject` (optional, e.g. `Physics` or `All Subjects`): Filter by subject
  - `page` (optional, default `1`): Page number
  - `limit` (optional, default `10`, max `100`): Items per page

### Example Request:
```http
GET /api/scheduled-exams/leaderboard/global?classLevel=10&page=1&limit=10 HTTP/1.1
Authorization: Bearer <STUDENT_TOKEN>
```

### Response (`200 OK`):
```json
{
  "statusCode": 200,
  "success": true,
  "message": "Global leaderboard retrieved successfully",
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 120,
    "totalPage": 12
  },
  "data": {
    "myStats": {
      "rank": 12,
      "rankDisplay": "#12",
      "studentName": "Arif Hassan (You)",
      "classLevel": "Class 10",
      "percentileText": "You are currently among the top 1% of students nationwide.",
      "totalTests": 24,
      "totalTestsDisplay": "24 Exams",
      "avgAccuracy": 88.4,
      "avgAccuracyDisplay": "88.4%",
      "totalPoints": 485,
      "totalPointsDisplay": "485 Pts"
    },
    "meritList": [
      {
        "rank": 1,
        "rankDisplay": "#1",
        "studentId": "user-uuid-1",
        "studentName": "Tanvir Ahmed",
        "studentAvatar": null,
        "institution": null,
        "score": 25,
        "totalMarks": 25,
        "scoreDisplay": "25 / 25",
        "accuracy": 100,
        "accuracyDisplay": "100%",
        "timeTakenSeconds": 734,
        "timeTakenDisplay": "12m 14s",
        "isCurrentUser": false
      },
      {
        "rank": 12,
        "rankDisplay": "#12 (You)",
        "studentId": "my-user-uuid",
        "studentName": "Arif Hassan",
        "studentAvatar": null,
        "institution": null,
        "score": 23.75,
        "totalMarks": 25,
        "scoreDisplay": "23.75 / 25",
        "accuracy": 95,
        "accuracyDisplay": "95%",
        "timeTakenSeconds": 980,
        "timeTakenDisplay": "16m 20s",
        "isCurrentUser": true
      }
    ]
  }
}
```

### Example Request:
```http
GET /api/scheduled-exams/c7a8b9d0-1234-5678-9101-abcdef123456/leaderboard?page=1&limit=20 HTTP/1.1
Authorization: Bearer <OPTIONAL_STUDENT_TOKEN>
```

### Response (`200 OK`):
```json
{
  "statusCode": 200,
  "success": true,
  "message": "Leaderboard retrieved successfully",
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "totalPage": 8
  },
  "data": {
    "leaderboard": [
      {
        "rank": 1,
        "studentId": "user-uuid-1",
        "studentName": "Sadia Islam",
        "studentAvatar": "https://example.com/avatar1.jpg",
        "score": 20,
        "totalScore": 20,
        "timeTakenSeconds": 485,
        "submittedAt": "2026-11-09T08:15:30.000Z"
      },
      {
        "rank": 2,
        "studentId": "user-uuid-2",
        "studentName": "Tanvir Hasan",
        "studentAvatar": null,
        "score": 19,
        "totalScore": 20,
        "timeTakenSeconds": 520,
        "submittedAt": "2026-11-09T08:16:10.000Z"
      }
    ],
    "myRank": {
      "rank": 5,
      "studentId": "my-user-uuid",
      "studentName": "Mehedi Hasan",
      "studentAvatar": "https://example.com/my-pic.jpg",
      "score": 18,
      "totalScore": 20,
      "timeTakenSeconds": 610,
      "submittedAt": "2026-11-09T08:20:00.000Z"
    }
  }
}
```

---

## 5. Submit Exam Answers
Submits a student's answers for grading. Works for both `SCHEDULED` exams and `AI_GENERATED` practice sets.

- **Method:** `POST`
- **Endpoint:** `/exam-attempts/:setId/submit`
- **Access:** Student Only (`Bearer <STUDENT_TOKEN>`)
- **Path Parameter:**
  - `setId`: MCQ set UUID
- **Request Body:**
```json
{
  "answers": [
    {
      "questionId": "q-uuid-1",
      "selectedOption": "A"
    },
    {
      "questionId": "q-uuid-2",
      "selectedOption": "C"
    }
  ]
}
```

### Response (`201 CREATED`):
```json
{
  "statusCode": 201,
  "success": true,
  "message": "MCQ submitted and result saved successfully",
  "data": {
    "attemptId": "attempt-uuid-99",
    "setId": "c7a8b9d0-1234-5678-9101-abcdef123456",
    "title": "Ch 01: Exam-01 (HSC)",
    "subject": "Information and Communication Technology",
    "classLevel": 11,
    "submittedAt": "2026-11-09T08:20:00.000Z",
    "summary": {
      "score": 18,
      "totalScore": 20,
      "correctAnswers": 18,
      "wrongAnswers": 2,
      "accuracy": 90
    },
    "questions": [
      {
        "questionId": "q-uuid-1",
        "questionOrder": 1,
        "question": "বিশ্বগ্রাম ধারণার প্রবক্তা কে?",
        "options": {
          "A": "মার্শাল ম্যাকলুহান",
          "B": "টিম বার্নার্স লি",
          "C": "বিল গেটস",
          "D": "স্টিভ জবস"
        },
        "selectedOption": "A",
        "correctOption": "A",
        "isCorrect": true,
        "explanation": "কানাডিয়ান তাত্ত্বিক মার্শাল ম্যাকলুহান ১৯৬২ সালে গ্লোবাল ভিলেজ বা বিশ্বগ্রাম ধারণাটি প্রকাশ করেন।"
      }
    ]
  }
}
```

---

## 6. Get Saved Exam Result & Solutions
Fetches the detailed result, accuracy, and full explanations for a completed exam.

- **Method:** `GET`
- **Endpoint:** `/exam-attempts/:setId/result`
- **Access:** Student Only (`Bearer <STUDENT_TOKEN>`)
- **Path Parameter:**
  - `setId`: MCQ set UUID

### Response (`200 OK`):
Same shape as the `submit` response data above (including `summary` and `questions` with `correctOption`, `selectedOption`, `isCorrect`, and `explanation`).

---

## 7. Get Student Completed Exams History
Fetches history of past exams taken by the student.

- **Method:** `GET`
- **Endpoint:** `/exam-attempts/history`
- **Access:** Student Only (`Bearer <STUDENT_TOKEN>`)
- **Query Parameters:**
  - `type` (optional, default `ALL`): `ALL` | `SCHEDULED` | `AI_GENERATED`

### Response (`200 OK`):
```json
{
  "statusCode": 200,
  "success": true,
  "message": "Completed MCQ sets retrieved successfully",
  "meta": {
    "total": 5,
    "scheduled": 2,
    "aiGenerated": 3
  },
  "data": [
    {
      "attemptId": "attempt-uuid-99",
      "setId": "c7a8b9d0-1234-5678-9101-abcdef123456",
      "title": "Ch 01: Exam-01 (HSC)",
      "subject": "Information and Communication Technology",
      "classLevel": 11,
      "type": "SCHEDULED",
      "score": 18,
      "totalScore": 20,
      "accuracy": 90,
      "startedAt": "2026-11-09T08:00:00.000Z",
      "submittedAt": "2026-11-09T08:20:00.000Z"
    }
  ]
}
```

---

## 8. Admin: Create Scheduled Exam
Creates a new scheduled or anytime exam with questions.

- **Method:** `POST`
- **Endpoint:** `/scheduled-exams`
- **Access:** Admin Only (`Bearer <ADMIN_TOKEN>`)
- **Request Body:**
```json
{
  "title": "Ch 01: Exam-01 (HSC)",
  "classLevel": 11,
  "subject": "Information and Communication Technology",
  "startTime": "2026-11-15T10:00:00.000Z", // Or null/omit for Anytime access
  "endTime": "2026-11-15T12:00:00.000Z",   // Or null/omit for Anytime access
  "durationMinutes": 20,
  "isPublished": true,
  "questions": [
    {
      "question": "বিশ্বগ্রাম ধারণার প্রবক্তা কে?",
      "optionA": "মার্শাল ম্যাকলুহান",
      "optionB": "টিম বার্নার্স লি",
      "optionC": "বিল গেটস",
      "optionD": "স্টিভ জবস",
      "correctOption": "A",
      "explanation": "মার্শাল ম্যাকলুহান ১৯৬২ সালে বিশ্বগ্রাম ধারণার প্রবর্তন করেন।",
      "chapter": "তথ্য ও যোগাযোগ প্রযুক্তি : বিশ্ব ও বাংলাদেশ প্রেক্ষিত"
    }
  ],
  "existingQuestionIds": []
}
```

### Response (`201 CREATED`):
```json
{
  "statusCode": 201,
  "success": true,
  "message": "Scheduled exam created successfully",
  "data": {
    "id": "c7a8b9d0-1234-5678-9101-abcdef123456",
    "title": "Ch 01: Exam-01 (HSC)",
    "classLevel": 11,
    "subject": "Information and Communication Technology",
    "startTime": "2026-11-15T10:00:00.000Z",
    "endTime": "2026-11-15T12:00:00.000Z",
    "durationMinutes": 20,
    "isPublished": true,
    "createdAt": "2026-11-09T08:00:00.000Z",
    "totalQuestions": 1
  }
}
```

---

## 9. Admin: Update Scheduled Exam
- **Method:** `PATCH`
- **Endpoint:** `/scheduled-exams/:id`
- **Access:** Admin Only (`Bearer <ADMIN_TOKEN>`)
- **Request Body:** (All fields optional)
```json
{
  "title": "Ch 01: Exam-01 (Updated Title)",
  "durationMinutes": 25,
  "isPublished": true,
  "startTime": "2026-11-15T11:00:00.000Z",
  "endTime": "2026-11-15T13:00:00.000Z"
}
```
### Response (`200 OK`):
Returns the updated exam object.

---

## 10. Admin: Delete Scheduled Exam
- **Method:** `DELETE`
- **Endpoint:** `/scheduled-exams/:id`
- **Access:** Admin Only (`Bearer <ADMIN_TOKEN>`)
- **Response (`200 OK`):**
```json
{
  "statusCode": 200,
  "success": true,
  "message": "Scheduled exam deleted successfully",
  "data": null
}
```
*(If students have already started or submitted attempts, deletion is blocked with `400 BAD REQUEST` to protect exam history).*
