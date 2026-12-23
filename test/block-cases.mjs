export const blockCases = ["$$", "%%"].flatMap((m) =>
  [
    [
      m + " 서로 다른 두 문단의 기호",
      ["# A", "pid " + m + " here", "# B", "again " + m + " there", "# C"],
      [
        [0, "A"],
        [4, "B"],
        [8, "C"],
      ],
    ],
    [
      m + " 제목 끝의 기호",
      ["# A " + m, "# B", "# C " + m],
      [
        [0, "A " + m],
        [2, "B"],
        [4, "C " + m],
      ],
    ],
    [
      m + " 글자가 붙은 미종료 블록",
      ["# A", m + "x=1", "# B", "# C"],
      [[0, "A"]],
    ],
    [
      m + " 본문 기호 다음 줄 앞에서 시작",
      ["# A", "cost " + m, "# B", m + " next", "# C"],
      [
        [0, "A"],
        [4, "B"],
      ],
    ],
    [
      m + " 공백 세 칸에서 시작, 본문 중간에서 종료",
      ["# A", "   " + m + "start", "# hidden", "end " + m + " here", "# B"],
      [
        [0, "A"],
        [8, "B"],
      ],
    ],
    [
      m + " 공백 네 칸은 코드",
      ["# A", "    " + m + "start", "# B"],
      [
        [0, "A"],
        [4, "B"],
      ],
    ],
  ].map(([name, parts, expected]) => ({
    name,
    note: parts.join("\n\n"),
    expected,
  })),
);
