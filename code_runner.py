import io
import traceback
from typing import Dict, Any, List
import contextlib
import signal
import builtins

class TimeoutError(Exception):
    pass

def timeout_handler(signum, frame):
    raise TimeoutError("Code execution timed out")


ALLOWED_MODULES = {
    "math", "random", "datetime", "json", "re", "string",
    "numpy", "pandas", "matplotlib", "seaborn", "scipy",
    "sklearn", "tensorflow", "torch", "torchvision", "statsmodels",
    "cv2", "nltk", "textblob", "pydicom", "tweepy", "requests",
    "redis", "celery", "fake_useragent", "bs4", "geopandas", "folium",
    "googletrans", "lime", "imblearn", "dask", "datasketch", "plotly",
    "networkx", "prophet", "mediapipe", "mmh3", "ortools", "pytesseract",
    "pywavelets", "praw", "schedule", "sqlalchemy", "torchmetrics",
    "umap", "bitarray", "cvxopt", "openai", "langdetect", "docx",
    "pypdf2", "chardet"
}

SAFE_BUILTINS = {
    'abs': abs, 'all': all, 'any': any, 'bool': bool, 'dict': dict,
    'enumerate': enumerate, 'filter': filter, 'float': float, 'int': int,
    'len': len, 'list': list, 'map': map, 'max': max, 'min': min,
    'range': range, 'reversed': reversed, 'round': round, 'set': set,
    'sorted': sorted, 'str': str, 'sum': sum, 'tuple': tuple, 'zip': zip,
    'print': print, 'True': True, 'False': False, 'None': None,
}

# إعادة تعريف import بحيث لا يسمح إلا بالمكتبات الموجودة في القائمة البيضاء
def safe_import(name, globals=None, locals=None, fromlist=(), level=0):
    root_module = name.split(".")[0]
    if root_module not in ALLOWED_MODULES:
        raise ImportError(f"محاولة استيراد مكتبة غير مسموح بها: '{root_module}'")
    return builtins.__import__(name, globals, locals, fromlist, level)

def run_code(code: str, test_cases: List[Dict[str, Any]], function_name: str) -> Dict[str, Any]:
    results = {
        "success": False,
        "passed": 0,
        "total": len(test_cases),
        "test_results": [],
        "error": None,
        "output": ""
    }

    if len(code) > 10000:
        results["error"] = "الكود طويل جداً. الحد الأقصى هو 10000 حرف."
        return results

    try:
        restricted_globals = {
            '__builtins__': SAFE_BUILTINS.copy(),
            '__name__': '__main__',
            '__doc__': None,
            '__import__': safe_import  # بديل آمن
        }

        local_scope = {}
        exec(code, restricted_globals, local_scope)

        if function_name not in local_scope:
            results["error"] = f"الدالة '{function_name}' غير موجودة. تأكد من اسم الدالة."
            return results

        user_function = local_scope[function_name]

        for i, test_case in enumerate(test_cases):
            test_input = test_case["input"]
            expected_output = test_case["expected"]

            try:
                signal.signal(signal.SIGALRM, timeout_handler)
                signal.alarm(60)  

                output_capture = io.StringIO()
                with contextlib.redirect_stdout(output_capture):
                    actual_output = user_function(**test_input)

                signal.alarm(0)

                captured_output = output_capture.getvalue()
                if captured_output:
                    results["output"] += captured_output

                passed = actual_output == expected_output

                if passed:
                    results["passed"] += 1

                results["test_results"].append({
                    "test_number": i + 1,
                    "input": test_input,
                    "expected": expected_output,
                    "actual": actual_output,
                    "passed": passed
                })

            except TimeoutError:
                signal.alarm(0)
                results["test_results"].append({
                    "test_number": i + 1,
                    "input": test_input,
                    "expected": expected_output,
                    "actual": None,
                    "passed": False,
                    "error": "انتهت مهلة التنفيذ (أكثر من 4 ثوانٍ)"
                })
            except Exception as e:
                signal.alarm(0)
                results["test_results"].append({
                    "test_number": i + 1,
                    "input": test_input,
                    "expected": expected_output,
                    "actual": None,
                    "passed": False,
                    "error": str(e)
                })

        results["success"] = results["passed"] == results["total"]

    except SyntaxError as e:
        results["error"] = f"خطأ في بناء الجملة (Syntax Error): {str(e)}"
    except Exception as e:
        results["error"] = f"خطأ في التنفيذ: {str(e)}\n{traceback.format_exc()}"

    return results
