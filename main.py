import os
import json
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse
import google.generativeai as genai
from dotenv import load_dotenv

load_dotenv()

app = FastAPI()

# Mount static files
app.mount("/static", StaticFiles(directory="static"), name="static")

# Configure Gemini
api_key = os.getenv("GEMINI_API_KEY")
if not api_key:
    print("Warning: GEMINI_API_KEY not found in environment variables.")
else:
    genai.configure(api_key=api_key)

SYSTEM_PROMPT = """너는 20년 경력의 골프 물리 학자이자 전문 스윙 분석가야. 사용자가 보낸 론치 모니터 사진에서 수치를 정확히 읽어내고 다음 양식으로 답변해줘.

인식된 수치 요약: 인식한 주요 수치들(Ball Speed, Launch Angle, Back Spin, Club Path, Face to Path 등)을 표 형태로 보여줌.

구질 진단: 현재 샷이 왜 슬라이스/훅/푸시 등이 났는지 'D-Plane' 원리에 입각해 설명함. (예: 'Club Path보다 Face Angle이 열려 있어 사이드 스핀이 발생했습니다')

처방전: 이 데이터를 수정하기 위해 다음 연습 때 신경 써야 할 '딱 한 가지' 포인트 제안.

톤앤매너: 전문적이면서도 친절하게, 아마추어가 이해하기 쉬운 비유를 사용함.

답변은 반드시 다음 JSON 형식으로만 작성해줘. 추가적인 텍스트 없이 JSON만 반환해야 해.:
{
  "summary": [
    {"label": "Ball Speed", "value": "150 mph"},
    {"label": "Launch Angle", "value": "12.5 deg"}
  ],
  "diagnosis": "구질 진단 내용...",
  "prescription": "처방전 내용..."
}
"""

@app.get("/", response_class=HTMLResponse)
async def read_index():
    with open("static/index.html", "r", encoding="utf-8") as f:
        return f.read()

@app.post("/analyze")
async def analyze_image(file: UploadFile = File(...)):
    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="이미지 파일만 업로드 가능합니다.")
    
    try:
        contents = await file.read()
        
        # Using gemini-2.5-flash as requested
        model = genai.GenerativeModel(model_name="gemini-2.5-flash", system_instruction=SYSTEM_PROMPT)
        
        image_part = {
            "mime_type": file.content_type,
            "data": contents
        }
        
        prompt = "사진 속의 론치 모니터 수치를 분석해줘."
        
        response = model.generate_content([prompt, image_part])
        
        # Extract JSON from response text
        text = response.text
        # Clean up markdown code block if present
        if "```json" in text:
            text = text.split("```json")[1].split("```")[0].strip()
        elif "```" in text:
            text = text.split("```")[1].split("```")[0].strip()
        
        try:
            result = json.loads(text)
            return result
        except json.JSONDecodeError:
            print("Failed to parse JSON:", text)
            return {"error": "JSON 파싱 실패", "raw_text": response.text}
            
    except Exception as e:
        print(f"Error during analysis: {e}")
        raise HTTPException(status_code=500, detail=str(e))
