const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync(__dirname + '/main.ts', 'utf8');

function dedup(input) {
  let output;
  const fakeFs = {
    readdirSync: () => ['case.in'],
    readFileSync: () => Buffer.from(input),
    writeFileSync: (path, data) => {
      assert.equal(path, '/out/case.out');
      output = Buffer.from(data);
    }
  };
  vm.runInNewContext(source, {
    Buffer,
    process: { env: { MAKEFUN_INPUT_DIR: '/in', MAKEFUN_OUTPUT_DIR: '/out' } },
    require: (id) => {
      assert.equal(id, 'node:fs');
      return fakeFs;
    }
  });
  return output;
}

function check(input, expected) {
  assert.deepEqual(dedup(input), Buffer.from(expected));
}

check('banana\napple\ncherry\nbanana\ndate\napple\n', 'cherry\nbanana\ndate\napple\n');
check('x\nx\nx\n', 'x\n');
check('  one line, with blanks at both ends and café in it \n', '  one line, with blanks at both ends and café in it \n');
check('   \n \n   \n', ' \n   \n');
check('a\u2028b\na\u2028b\n', 'a\u2028b\n');
check('é\ne\u0301\né\n', 'e\u0301\né\n');
check('Case\ncase\nCase\n', 'case\nCase\n');
const longA = 'a'.repeat(5000) + 'x';
const longB = 'a'.repeat(5000) + 'y';
check(longA + '\n' + longB + '\n' + longA + '\n', longB + '\n' + longA + '\n');
const many = Array.from({ length: 5000 }, (_, i) => 'k' + i).join('\n') + '\n';
check(many + many, many);
check('10\n2\n10\n1\n', '2\n10\n1\n');
console.log('10 regression cases passed');
