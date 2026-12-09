// Rewrites the OpenAPI 3.1 spec into the 3.0 form that openapi-generator 5.x can parse.
const fs = require('fs');

const [input, output] = process.argv.slice(2);
const spec = JSON.parse(fs.readFileSync(input, 'utf8'));

function walk(node) {
  if (Array.isArray(node)) {
    node.forEach(walk);
    return;
  }
  if (node === null || typeof node !== 'object') {
    return;
  }

  delete node['x-group-parameters'];

  if (Array.isArray(node.type)) {
    if (node.type.includes('null')) {
      node.nullable = true;
    }
    node.type = node.type.find((type) => type !== 'null');
  }

  for (const key of ['oneOf', 'anyOf']) {
    if (Array.isArray(node[key]) && node[key].some((schema) => schema.type === 'null')) {
      node[key] = node[key].filter((schema) => schema.type !== 'null');
      node.nullable = true;
    }
  }

  for (const [exclusive, inclusive] of [['exclusiveMinimum', 'minimum'], ['exclusiveMaximum', 'maximum']]) {
    if (typeof node[exclusive] === 'number') {
      node[inclusive] = node[exclusive];
      node[exclusive] = true;
    }
  }

  // Schema `examples` is a list in 3.1; media type `examples` stays a map in 3.0.
  if (Array.isArray(node.examples)) {
    node.example = node.examples[0];
    delete node.examples;
  }

  Object.values(node).forEach(walk);
}

walk(spec);
spec.openapi = '3.0.3';
fs.writeFileSync(output, JSON.stringify(spec, null, 2));
