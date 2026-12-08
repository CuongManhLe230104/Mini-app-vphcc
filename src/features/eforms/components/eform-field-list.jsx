import { getFieldMaxLength, isFieldRequired } from "../validation.js";

/**
 * Danh sách trường nhập liệu eForm dùng chung, bảo đảm liên kết label-input (htmlFor/id),
 * cỡ chữ >= 16px và vùng bấm >= 44px cho thiết bị di động.
 */
export default function EformFieldList({
  fields,
  values,
  errors,
  onChange,
  idPrefix = "eform",
  disabled = false,
}) {
  return (
    <div className="space-y-3.5">
      {fields.map((field) => {
        const inputId = `${idPrefix}-${field.key}`;
        const errorId = `${inputId}-error`;
        const fieldError = errors?.[field.key];
        const required = isFieldRequired(field, values);
        const borderCls = fieldError ? "border-red-500" : "border-gray-300";

        return (
          <div key={field.key}>
            <label
              htmlFor={inputId}
              className="block text-base font-semibold text-gray-800 mb-1"
            >
              {field.label}{" "}
              {required && (
                <span className="text-red-600" aria-hidden="true">
                  *
                </span>
              )}
            </label>

            {field.type === "select" ? (
              <select
                id={inputId}
                disabled={disabled}
                aria-required={required}
                value={values?.[field.key] || ""}
                onChange={(e) => onChange(field.key, e.target.value)}
                aria-invalid={Boolean(fieldError)}
                aria-describedby={fieldError ? errorId : undefined}
                className={`w-full min-h-[44px] px-3 py-2 border rounded-xl text-base bg-white ${borderCls}`}
              >
                <option value="">-- Chọn mục phù hợp --</option>
                {(field.options || []).map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            ) : field.type === "textarea" ? (
              <textarea
                id={inputId}
                disabled={disabled}
                aria-required={required}
                maxLength={getFieldMaxLength(field)}
                rows={3}
                value={values?.[field.key] || ""}
                placeholder={field.placeholder}
                onChange={(e) => onChange(field.key, e.target.value)}
                aria-invalid={Boolean(fieldError)}
                aria-describedby={fieldError ? errorId : undefined}
                className={`w-full min-h-[88px] px-3 py-2 border rounded-xl text-base bg-white ${borderCls}`}
              />
            ) : (
              <input
                id={inputId}
                disabled={disabled}
                aria-required={required}
                inputMode={field.inputMode}
                maxLength={getFieldMaxLength(field)}
                type={field.type || "text"}
                value={values?.[field.key] || ""}
                placeholder={field.placeholder}
                onChange={(e) => onChange(field.key, e.target.value)}
                aria-invalid={Boolean(fieldError)}
                aria-describedby={fieldError ? errorId : undefined}
                className={`w-full min-h-[44px] px-3 py-2 border rounded-xl text-base bg-white ${borderCls}`}
              />
            )}

            {fieldError && (
              <p id={errorId} role="alert" className="text-red-600 text-sm mt-1">
                {fieldError}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
