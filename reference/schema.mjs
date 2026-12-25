// The part of JSON Schema that the schemas in this repository use, so that checking them needs no packages.
// An unknown keyword is an error, because ignoring one would silently check less than the schema says.

const KEYWORDS = new Set([
  "$schema", "$defs", "$ref", "title", "description", "type", "const", "enum", "required", "properties",
  "additionalProperties", "items", "minItems", "uniqueItems", "pattern", "minimum", "maximum", "allOf", "if", "then",
]);

const isObject = (value) => typeof value === "object" && value !== null && !Array.isArray(value);

const TYPES = {
  object: isObject,
  array: Array.isArray,
  string: (value) => typeof value === "string",
  integer: Number.isInteger,
  boolean: (value) => typeof value === "boolean",
};

/**
 * Returns what is wrong with the value, as a list of texts; an empty list means that it is valid.
 *
 * With `tolerant`, a field the schema does not name is ignored, which is how an app reads a document from a newer server.
 */
export function problems(root, value, { tolerant = false, at = "#" } = {}) {
  const start = at === "#" ? root : resolve(root, at);
  return visit(start, value, "$");

  function visit(schema, value, path) {
    if (schema === false) return [`${path} is not allowed`];
    if (schema === true) return [];
    for (const key of Object.keys(schema)) {
      if (!KEYWORDS.has(key)) throw new Error(`The schema keyword ${key} is not supported`);
    }
    const found = [];
    if (schema.$ref) found.push(...visit(resolve(root, schema.$ref), value, path));
    if (schema.type && !TYPES[schema.type](value)) return [...found, `${path} is not of type ${schema.type}`];
    if ("const" in schema && value !== schema.const) found.push(`${path} is not ${JSON.stringify(schema.const)}`);
    if (schema.enum && !schema.enum.includes(value)) found.push(`${path} is not one of ${schema.enum.join(", ")}`);
    if (schema.pattern && typeof value === "string" && !new RegExp(schema.pattern, "u").test(value)) {
      found.push(`${path} does not match ${schema.pattern}`);
    }
    if ("minimum" in schema && typeof value === "number" && value < schema.minimum) {
      found.push(`${path} is less than ${schema.minimum}`);
    }
    if ("maximum" in schema && typeof value === "number" && value > schema.maximum) {
      found.push(`${path} is more than ${schema.maximum}`);
    }
    if (Array.isArray(value)) {
      if (value.length < (schema.minItems ?? 0)) found.push(`${path} has too few items`);
      if (schema.uniqueItems && new Set(value.map((item) => JSON.stringify(item))).size !== value.length) {
        found.push(`${path} has repeated items`);
      }
      if (schema.items) value.forEach((item, index) => found.push(...visit(schema.items, item, `${path}[${index}]`)));
    }
    if (isObject(value)) {
      for (const key of schema.required ?? []) {
        if (!Object.hasOwn(value, key)) found.push(`${path}.${key} is missing`);
      }
      for (const [key, field] of Object.entries(value)) {
        if (schema.properties && Object.hasOwn(schema.properties, key)) {
          found.push(...visit(schema.properties[key], field, `${path}.${key}`));
        } else if ("additionalProperties" in schema && !(tolerant && schema.additionalProperties === false)) {
          found.push(...visit(schema.additionalProperties, field, `${path}.${key}`));
        }
      }
    }
    for (const part of schema.allOf ?? []) found.push(...visit(part, value, path));
    if (schema.if && schema.then && visit(schema.if, value, path).length === 0) {
      found.push(...visit(schema.then, value, path));
    }
    return found;
  }
}

function resolve(root, ref) {
  return ref.slice(2).split("/").reduce((node, key) => {
    if (!isObject(node) || !Object.hasOwn(node, key)) throw new Error(`The schema has no ${ref}`);
    return node[key];
  }, root);
}
