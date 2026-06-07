# Vyom Visual Search Engine Implementation

## Goal

Implement a completely free visual product search engine inside the existing Vyom architecture.

Users should be able to:

* Upload an image from gallery
* Capture an image using camera
* Search products visually
* Receive the most visually similar products
* View similarity score

The implementation must use:

* Existing Expo React Native frontend
* Existing Express backend
* Existing FastAPI AI service
* Existing PostgreSQL + pgvector
* Existing product search infrastructure

The implementation must NOT use:

* OpenAI API
* Gemini API
* AWS Rekognition
* Pinecone
* Weaviate
* Qdrant Cloud
* Any paid service

Everything must be self-hosted and free.

---

# Architecture

Current Architecture:

Frontend (Expo React Native)
↓
Express Backend
↓
FastAPI AI Service
↓
PostgreSQL + pgvector

Visual search must integrate into this architecture.

---

# High-Level Flow

User Uploads Image

↓

React Native

↓

Express Backend

↓

FastAPI AI Service

↓

CLIP Model

↓

Image Embedding (512 Dimensions)

↓

PostgreSQL pgvector

↓

Nearest Neighbor Search

↓

Matching Products

↓

Frontend Result Screen

---

# Phase 1: Database Changes

Create migration:

ALTER TABLE products
ADD COLUMN image_embedding vector(512);

CREATE INDEX IF NOT EXISTS idx_products_image_embedding
ON products
USING ivfflat (image_embedding vector_cosine_ops)
WITH (lists = 100)
WHERE image_embedding IS NOT NULL;

Requirements:

* Do not remove existing embedding column.
* Existing semantic search must continue working.
* image_embedding is additional functionality.

---

# Phase 2: FastAPI AI Service

Folder Structure

ai-service/
└── app/
├── main.py
├── clip_service.py
├── image_embedding.py

Install Dependencies

pip install torch
pip install transformers
pip install pillow

Model

Use:

openai/clip-vit-base-patch32

Requirements:

* Load model once
* Cache globally
* Never reload per request

Create Service

clip_service.py

Functions:

generate_image_embedding(image)

generate_text_embedding(text)

Both functions must:

* Normalize vectors
* Return Python list
* Return 512 dimensions

---

# Phase 3: Image Embedding Endpoint

Create endpoint:

POST /image-embedding

Accept:

multipart/form-data

Field:

image

Response:

{
  "dimensions": 512,
  "embedding": []
}

Validation:

* JPG
* JPEG
* PNG
* WEBP

Reject:

* GIF
* SVG
* Unsupported formats

Maximum Size:

5 MB

---

# Phase 4: Product Creation Integration

Current Product Creation Flow

Seller

↓

Upload Product

↓

Save Product

New Flow

Seller

↓

Upload Product Images

↓

Generate CLIP Embedding

↓

Store image_embedding

↓

Save Product

Rules:

* Use first product image
* If embedding generation fails:

  * image_embedding = NULL
  * Product creation must continue
* Never block product creation

---

# Phase 5: Backfill Existing Products

Create:

scripts/backfill-image-embeddings.js

Purpose:

Generate image embeddings for old products.

Flow:

Select products where image_embedding IS NULL

↓

Download first product image

↓

Call FastAPI image embedding endpoint

↓

Store vector

Batch Size:

50

Requirements:

* Continue after failure
* Log failed products
* Resume safely

Command:

node scripts/backfill-image-embeddings.js

---

# Phase 6: Express Backend

Create Route

src/routes/visualSearchRoutes.js

Endpoint

POST /api/v1/products/visual-search

Accept:

multipart/form-data

Field:

image

---

# Phase 7: Visual Search Service

Create:

src/services/visualSearchService.js

Responsibilities:

1. Receive image
2. Send image to FastAPI
3. Receive embedding
4. Query PostgreSQL
5. Return matching products

---

# PostgreSQL Query

SELECT
id,
name,
price,
images,
seller_id,
1 - (image_embedding <=> $1::vector) AS similarity
FROM products
WHERE image_embedding IS NOT NULL
AND in_stock = true
ORDER BY image_embedding <=> $1::vector
LIMIT 20;

---

# Match Percentage

Calculate:

const matchPercent =
Math.round(similarity * 100);

Clamp:

0 - 100

Response:

[
  {
    "id": "123",
    "name": "Red Floral Dress",
    "matchPercent": 94
  }
]

---

# Phase 8: Frontend

Install Packages

npx expo install expo-image-picker
npx expo install expo-camera

---

# Create Screen

src/screens/VisualSearchScreen.tsx

UI:

Title:

Search By Image

Buttons:

* Take Photo
* Choose From Gallery

Preview Area

Search Button:

Find Similar Products

---

# Gallery Integration

Use:

ImagePicker.launchImageLibraryAsync()

Requirements:

* Compress image
* Limit image size
* Show preview

---

# Camera Integration

Use:

Camera.takePictureAsync()

Requirements:

* Compress image
* Show preview

---

# Upload Service

Create:

src/services/visualSearchService.ts

Method:

searchByImage(imageUri)

Responsibilities:

* Create FormData
* Upload image
* Receive products

---

# Results Screen

Show:

Product Image

Product Name

Price

Match Percentage

Example:

94% Match

89% Match

85% Match

Sort by highest similarity.

---

# Search Entry Points

Add visual search button in:

1. Home Screen

Button:

Search By Image

2. Search Screen

Camera Icon

3. Product Detail

Find Similar Button

Flow:

Current Product Image

↓

Visual Search

↓

Similar Products

---

# Performance Requirements

Model:

* Load once

Database:

* Use IVFFlat index

Results:

* Limit 20

Upload:

* Max 5MB

Image:

* Compress before upload

API Timeout:

* 10 seconds

---

# Error Handling

No Match

{
  "products": []
}

UI:

No Similar Products Found

---

AI Service Down

{
  "error": "Visual search unavailable"
}

---

Invalid Image

{
  "error": "Unsupported image"
}

---

# Future-Proofing

Do not replace current semantic search.

Keep architecture ready for hybrid search.

Future Formula:

Final Score =
Visual Similarity
+
Text Similarity
+
Seller Rating
+
Distance Boost

Current implementation should only perform visual similarity search.

---

# Deliverables

Codex must generate:

1. Database migration
2. FastAPI CLIP service
3. Image embedding endpoint
4. Product creation integration
5. Backfill script
6. Express route
7. Visual search service
8. React Native screen
9. Camera integration
10. Gallery integration
11. API service
12. Result screen
13. Error handling
14. Documentation comments

Implementation must be production-ready and integrate cleanly with the existing Vyom codebase.