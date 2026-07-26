function validate(schema) {
  return (req, res, next) => {
    const errors = [];

    for (const [field, rules] of Object.entries(schema)) {
      let value = req.body[field];

      if (rules.required && (value === undefined || value === null || value === '')) {
        errors.push(`El campo '${field}' es obligatorio`);
        continue;
      }

      if (value !== undefined && value !== null && value !== '') {
        if (rules.type) {
          if (rules.type === 'number' && typeof value === 'string' && value.trim() !== '' && !isNaN(Number(value))) {
            req.body[field] = Number(value);
            value = Number(value);
          } else if (typeof value !== rules.type) {
            errors.push(`El campo '${field}' debe ser de tipo ${rules.type}`);
            continue;
          }
        }

        if (rules.enum && !rules.enum.includes(value)) {
          errors.push(`El campo '${field}' debe ser uno de: ${rules.enum.join(', ')}`);
        }

        if (rules.min !== undefined && typeof value === 'number' && value < rules.min) {
          errors.push(`El campo '${field}' debe ser mayor o igual a ${rules.min}`);
        }

        if (rules.max !== undefined && typeof value === 'number' && value > rules.max) {
          errors.push(`El campo '${field}' debe ser menor o igual a ${rules.max}`);
        }

        if (rules.pattern && typeof value === 'string' && !rules.pattern.test(value)) {
          errors.push(`El campo '${field}' tiene un formato inválido`);
        }
      }
    }

    if (errors.length > 0) {
      const error = new Error(errors.join('; '));
      error.statusCode = 400;
      error.code = 'VALIDATION_ERROR';
      error.details = errors;
      return next(error);
    }

    next();
  };
}

module.exports = { validate };
