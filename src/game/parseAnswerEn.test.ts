import { describe, expect, it } from 'vitest'
import { interpret, isCorrect } from './parseAnswerEn'

function expectAll(cases: Array<[heard: string, answer: number]>, expected: boolean) {
  for (const [heard, answer] of cases) {
    expect(isCorrect(heard, answer), `"${heard}" vs ${answer}`).toBe(expected)
  }
}

describe('exact parsing', () => {
  it('digits and number words', () => {
    expectAll(
      [
        ['42', 42],
        ['forty two', 42],
        ['forty-two', 42],
        ['Forty Two.', 42],
        ['six', 6],
        ['twelve', 12],
        ['sixteen', 16],
        ['eighty one', 81],
        ['ten', 10],
        ['twenty', 20],
      ],
      true,
    )
  })

  it('ignores filler words around the answer', () => {
    expectAll(
      [
        ['the answer is fifty six', 56],
        ["um it's 56", 56],
        ['seven eight fifty six', 56],
        ['seven times eight equals fifty six', 56],
      ],
      true,
    )
  })

  it('does not accept unrelated numbers', () => {
    expectAll(
      [
        ['twenty four', 20],
        ['twenty four', 4],
        ['24', 20],
        ['forty two', 40],
        ['forty two', 2],
        ['sixty', 6],
        ['thirty two', 42],
        ['12', 21],
      ],
      false,
    )
  })
})

describe('sound-alike words', () => {
  it('single-syllable answers heard as ordinary words', () => {
    expectAll(
      [
        ['won', 1],
        ['to', 2],
        ['too', 2],
        ['tree', 3],
        ['free', 3],
        ['for', 4],
        ['fore', 4],
        ['hive', 5],
        ['sex', 6],
        ['sick', 6],
        ['heaven', 7],
        ['ate', 8],
        ['eat', 8],
        ['nein', 9],
        ['mine', 9],
        ['tan', 10],
        ['then', 10],
      ],
      true,
    )
  })

  it('sound-alikes inside two-word numbers', () => {
    expectAll(
      [
        ['forty to', 42],
        ['fourty too', 42],
        ['twenty for', 24],
        ['fifty sex', 56],
        ['sixty tree', 63],
        ['twenty ate', 28],
      ],
      true,
    )
  })
})

describe('-teen and -ty', () => {
  it('are interchangeable', () => {
    expectAll(
      [
        ['40', 14],
        ['forty', 14],
        ['14', 40],
        ['fourteen', 40],
        ['50', 15],
        ['fifteen', 50],
        ['80', 18],
        ['13', 30],
        ['thirty', 13],
      ],
      true,
    )
  })

  it('only for the matching pair', () => {
    expectAll(
      [
        ['40', 15],
        ['14', 50],
        ['forty two', 14],
        ['12', 20],
        ['20', 12],
      ],
      false,
    )
  })
})

describe('several numbers in a row', () => {
  it('splits glued digits into two-digit groups', () => {
    expectAll(
      [
        ['4656', 56],
        ['4,656', 56],
        ['46 56', 56],
        ['forty six fifty six', 56],
        ['66', 6],
        ['six six', 6],
      ],
      true,
    )
    expectAll([['4656', 65]], false)
  })
})

describe('interpret', () => {
  it('returns the last number heard', () => {
    expect(interpret('forty six fifty six')).toBe(56)
    expect(interpret('twenty for')).toBe(24)
    expect(interpret('hello')).toBeNull()
  })
})
