import { useCallback, useEffect, useRef, useState } from "react";
import { validateEformValues } from "./validation.js";

function buildEmptyValues(schema) {
  const init = {};
  if (schema?.fields) {
    for (const f of schema.fields) init[f.key] = "";
  }
  return init;
}

/**
 * Hook quản lý trạng thái biểu mẫu điền eForm dùng chung giữa trang chi tiết và hộp thoại điền nhanh.
 */
export function useEformForm(schema, resetKey = "") {
  const [values, setValues] = useState(() => buildEmptyValues(schema));
  const [errors, setErrors] = useState({});
  const identityRef = useRef({ resetKey, stt: schema?.stt || "" });

  useEffect(() => {
    const previous = identityRef.current;
    // Metadata có thể tạm null khi tải lại. Bản nháp chỉ thuộc về mã biểu mẫu/phiên mở.
    if (previous.resetKey === resetKey && (!schema || previous.stt === schema.stt)) return;
    identityRef.current = { resetKey, stt: schema?.stt || "" };
    setValues(buildEmptyValues(schema));
    setErrors({});
  }, [schema, resetKey]);

  const setFieldValue = useCallback((key, val) => {
    setValues((prev) => ({ ...prev, [key]: val }));
    setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));
  }, []);

  const clearValues = useCallback(() => {
    setValues(buildEmptyValues(schema));
    setErrors({});
  }, [schema]);

  const applySampleValues = useCallback((sampleValues) => {
    if (!sampleValues) return;
    setValues({ ...sampleValues });
    setErrors({});
  }, []);

  const validate = useCallback((options) => {
    if (!schema) {
      return { valid: false, errors: { _form: "Biểu mẫu không khả dụng." } };
    }
    const result = validateEformValues(schema.stt, values, options);
    setErrors(result.valid ? {} : result.errors);
    return result;
  }, [schema, values]);

  return {
    values,
    errors,
    setFieldValue,
    clearValues,
    applySampleValues,
    validate,
  };
}
