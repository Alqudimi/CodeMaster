from typing import List, Dict, Any, Optional
import json
import os
import pickle

def read_challenges_json():
    try:
        
        current_dir = os.path.dirname(os.path.abspath(__file__))
        file_path = os.path.join(current_dir, 'challenges.json')
        print(file_path)
        
        with open(file_path, 'r', encoding='utf-8') as file:
            content = json.load(file)
            return content
            
    except FileNotFoundError:
        print("خطأ: ملف challenges.json غير موجود")
        return None
    except json.JSONDecodeError:
        print("خطأ: الملف ليس بصيغة JSON صحيحة")
        return None
    except Exception as e:
        print(f"حدث خطأ: {e}")
        return None

#read_challenges_json
CHALLENGES = read_challenges_json()
print(type(CHALLENGES))
def get_all_challenges() -> List[Dict[str, Any]]:
    return CHALLENGES


def get_challenge_by_id(challenge_id: int) -> Optional[Dict[str, Any]]:
    for challenge in CHALLENGES:
        if challenge["id"] == challenge_id:
            return challenge
    return None


def get_challenges_by_difficulty(difficulty: str) -> List[Dict[str, Any]]:
    return [c for c in CHALLENGES if c["difficulty"] == difficulty]
