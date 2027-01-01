import ts from 'typescript-eslint'
export default ts.config(...ts.configs.recommended, {
  rules: {
    complexity: ['error', 15],
    'max-lines-per-function': ['error', { max: 60, skipBlankLines: true, skipComments: true }],
    'max-lines': ['error', { max: 300, skipBlankLines: true }],
  },
})
