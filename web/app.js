// node_modules/chess.js/dist/esm/chess.js
function rootNode(comment) {
  return comment !== null ? { comment, variations: [] } : { variations: [] };
}
function node(move, suffix, nag, comment, variations) {
  const node = { move, variations };
  if (suffix) {
    node.suffix = suffix;
  }
  if (nag) {
    node.nag = nag;
  }
  if (comment !== null) {
    node.comment = comment;
  }
  return node;
}
function lineToTree(...nodes) {
  const [root, ...rest] = nodes;
  let parent = root;
  for (const child of rest) {
    if (child !== null) {
      parent.variations = [child, ...child.variations];
      child.variations = [];
      parent = child;
    }
  }
  return root;
}
function pgn(headers, game) {
  if (game.marker && game.marker.comment) {
    let node = game.root;
    while (true) {
      const next = node.variations[0];
      if (!next) {
        node.comment = game.marker.comment;
        break;
      }
      node = next;
    }
  }
  return {
    headers,
    root: game.root,
    result: (game.marker && game.marker.result) ?? undefined
  };
}
function peg$subclass(child, parent) {
  function C() {
    this.constructor = child;
  }
  C.prototype = parent.prototype;
  child.prototype = new C;
}
function peg$SyntaxError(message, expected, found, location) {
  var self = Error.call(this, message);
  if (Object.setPrototypeOf) {
    Object.setPrototypeOf(self, peg$SyntaxError.prototype);
  }
  self.expected = expected;
  self.found = found;
  self.location = location;
  self.name = "SyntaxError";
  return self;
}
peg$subclass(peg$SyntaxError, Error);
function peg$padEnd(str, targetLength, padString) {
  padString = padString || " ";
  if (str.length > targetLength) {
    return str;
  }
  targetLength -= str.length;
  padString += padString.repeat(targetLength);
  return str + padString.slice(0, targetLength);
}
peg$SyntaxError.prototype.format = function(sources) {
  var str = "Error: " + this.message;
  if (this.location) {
    var src = null;
    var k;
    for (k = 0;k < sources.length; k++) {
      if (sources[k].source === this.location.source) {
        src = sources[k].text.split(/\r\n|\n|\r/g);
        break;
      }
    }
    var s = this.location.start;
    var offset_s = this.location.source && typeof this.location.source.offset === "function" ? this.location.source.offset(s) : s;
    var loc = this.location.source + ":" + offset_s.line + ":" + offset_s.column;
    if (src) {
      var e = this.location.end;
      var filler = peg$padEnd("", offset_s.line.toString().length, " ");
      var line = src[s.line - 1];
      var last = s.line === e.line ? e.column : line.length + 1;
      var hatLen = last - s.column || 1;
      str += `
 --> ` + loc + `
` + filler + ` |
` + offset_s.line + " | " + line + `
` + filler + " | " + peg$padEnd("", s.column - 1, " ") + peg$padEnd("", hatLen, "^");
    } else {
      str += `
 at ` + loc;
    }
  }
  return str;
};
peg$SyntaxError.buildMessage = function(expected, found) {
  var DESCRIBE_EXPECTATION_FNS = {
    literal: function(expectation) {
      return '"' + literalEscape(expectation.text) + '"';
    },
    class: function(expectation) {
      var escapedParts = expectation.parts.map(function(part) {
        return Array.isArray(part) ? classEscape(part[0]) + "-" + classEscape(part[1]) : classEscape(part);
      });
      return "[" + (expectation.inverted ? "^" : "") + escapedParts.join("") + "]";
    },
    any: function() {
      return "any character";
    },
    end: function() {
      return "end of input";
    },
    other: function(expectation) {
      return expectation.description;
    }
  };
  function hex(ch) {
    return ch.charCodeAt(0).toString(16).toUpperCase();
  }
  function literalEscape(s) {
    return s.replace(/\\/g, "\\\\").replace(/"/g, "\\\"").replace(/\0/g, "\\0").replace(/\t/g, "\\t").replace(/\n/g, "\\n").replace(/\r/g, "\\r").replace(/[\x00-\x0F]/g, function(ch) {
      return "\\x0" + hex(ch);
    }).replace(/[\x10-\x1F\x7F-\x9F]/g, function(ch) {
      return "\\x" + hex(ch);
    });
  }
  function classEscape(s) {
    return s.replace(/\\/g, "\\\\").replace(/\]/g, "\\]").replace(/\^/g, "\\^").replace(/-/g, "\\-").replace(/\0/g, "\\0").replace(/\t/g, "\\t").replace(/\n/g, "\\n").replace(/\r/g, "\\r").replace(/[\x00-\x0F]/g, function(ch) {
      return "\\x0" + hex(ch);
    }).replace(/[\x10-\x1F\x7F-\x9F]/g, function(ch) {
      return "\\x" + hex(ch);
    });
  }
  function describeExpectation(expectation) {
    return DESCRIBE_EXPECTATION_FNS[expectation.type](expectation);
  }
  function describeExpected(expected) {
    var descriptions = expected.map(describeExpectation);
    var i, j;
    descriptions.sort();
    if (descriptions.length > 0) {
      for (i = 1, j = 1;i < descriptions.length; i++) {
        if (descriptions[i - 1] !== descriptions[i]) {
          descriptions[j] = descriptions[i];
          j++;
        }
      }
      descriptions.length = j;
    }
    switch (descriptions.length) {
      case 1:
        return descriptions[0];
      case 2:
        return descriptions[0] + " or " + descriptions[1];
      default:
        return descriptions.slice(0, -1).join(", ") + ", or " + descriptions[descriptions.length - 1];
    }
  }
  function describeFound(found) {
    return found ? '"' + literalEscape(found) + '"' : "end of input";
  }
  return "Expected " + describeExpected(expected) + " but " + describeFound(found) + " found.";
};
function peg$parse(input, options) {
  options = options !== undefined ? options : {};
  var peg$FAILED = {};
  var peg$source = options.grammarSource;
  var peg$startRuleFunctions = { pgn: peg$parsepgn };
  var peg$startRuleFunction = peg$parsepgn;
  var peg$c0 = "[";
  var peg$c1 = '"';
  var peg$c2 = "]";
  var peg$c3 = ".";
  var peg$c4 = "O-O-O";
  var peg$c5 = "O-O";
  var peg$c6 = "0-0-0";
  var peg$c7 = "0-0";
  var peg$c8 = "$";
  var peg$c9 = "{";
  var peg$c10 = "}";
  var peg$c11 = ";";
  var peg$c12 = "(";
  var peg$c13 = ")";
  var peg$c14 = "1-0";
  var peg$c15 = "0-1";
  var peg$c16 = "1/2-1/2";
  var peg$c17 = "*";
  var peg$r0 = /^[a-zA-Z]/;
  var peg$r1 = /^[^"]/;
  var peg$r2 = /^[0-9]/;
  var peg$r3 = /^[.]/;
  var peg$r4 = /^[a-zA-Z1-8\-=]/;
  var peg$r5 = /^[+#]/;
  var peg$r6 = /^[!?]/;
  var peg$r7 = /^[^}]/;
  var peg$r8 = /^[^\r\n]/;
  var peg$r9 = /^[ \t\r\n]/;
  var peg$e0 = peg$otherExpectation("tag pair");
  var peg$e1 = peg$literalExpectation("[", false);
  var peg$e2 = peg$literalExpectation('"', false);
  var peg$e3 = peg$literalExpectation("]", false);
  var peg$e4 = peg$otherExpectation("tag name");
  var peg$e5 = peg$classExpectation([["a", "z"], ["A", "Z"]], false, false);
  var peg$e6 = peg$otherExpectation("tag value");
  var peg$e7 = peg$classExpectation(['"'], true, false);
  var peg$e8 = peg$otherExpectation("move number");
  var peg$e9 = peg$classExpectation([["0", "9"]], false, false);
  var peg$e10 = peg$literalExpectation(".", false);
  var peg$e11 = peg$classExpectation(["."], false, false);
  var peg$e12 = peg$otherExpectation("standard algebraic notation");
  var peg$e13 = peg$literalExpectation("O-O-O", false);
  var peg$e14 = peg$literalExpectation("O-O", false);
  var peg$e15 = peg$literalExpectation("0-0-0", false);
  var peg$e16 = peg$literalExpectation("0-0", false);
  var peg$e17 = peg$classExpectation([["a", "z"], ["A", "Z"], ["1", "8"], "-", "="], false, false);
  var peg$e18 = peg$classExpectation(["+", "#"], false, false);
  var peg$e19 = peg$otherExpectation("suffix annotation");
  var peg$e20 = peg$classExpectation(["!", "?"], false, false);
  var peg$e21 = peg$otherExpectation("NAG");
  var peg$e22 = peg$literalExpectation("$", false);
  var peg$e23 = peg$otherExpectation("brace comment");
  var peg$e24 = peg$literalExpectation("{", false);
  var peg$e25 = peg$classExpectation(["}"], true, false);
  var peg$e26 = peg$literalExpectation("}", false);
  var peg$e27 = peg$otherExpectation("rest of line comment");
  var peg$e28 = peg$literalExpectation(";", false);
  var peg$e29 = peg$classExpectation(["\r", `
`], true, false);
  var peg$e30 = peg$otherExpectation("variation");
  var peg$e31 = peg$literalExpectation("(", false);
  var peg$e32 = peg$literalExpectation(")", false);
  var peg$e33 = peg$otherExpectation("game termination marker");
  var peg$e34 = peg$literalExpectation("1-0", false);
  var peg$e35 = peg$literalExpectation("0-1", false);
  var peg$e36 = peg$literalExpectation("1/2-1/2", false);
  var peg$e37 = peg$literalExpectation("*", false);
  var peg$e38 = peg$otherExpectation("whitespace");
  var peg$e39 = peg$classExpectation([" ", "\t", "\r", `
`], false, false);
  var peg$f0 = function(headers, game) {
    return pgn(headers, game);
  };
  var peg$f1 = function(tagPairs) {
    return Object.fromEntries(tagPairs);
  };
  var peg$f2 = function(tagName, tagValue) {
    return [tagName, tagValue];
  };
  var peg$f3 = function(root, marker) {
    return { root, marker };
  };
  var peg$f4 = function(comment, moves) {
    return lineToTree(rootNode(comment), ...moves.flat());
  };
  var peg$f5 = function(san, suffix, nag, comment, variations) {
    return node(san, suffix, nag, comment, variations);
  };
  var peg$f6 = function(nag) {
    return nag;
  };
  var peg$f7 = function(comment) {
    return comment.replace(/[\r\n]+/g, " ");
  };
  var peg$f8 = function(comment) {
    return comment.trim();
  };
  var peg$f9 = function(line) {
    return line;
  };
  var peg$f10 = function(result, comment) {
    return { result, comment };
  };
  var peg$currPos = options.peg$currPos | 0;
  var peg$posDetailsCache = [{ line: 1, column: 1 }];
  var peg$maxFailPos = peg$currPos;
  var peg$maxFailExpected = options.peg$maxFailExpected || [];
  var peg$silentFails = options.peg$silentFails | 0;
  var peg$result;
  if (options.startRule) {
    if (!(options.startRule in peg$startRuleFunctions)) {
      throw new Error(`Can't start parsing from rule "` + options.startRule + '".');
    }
    peg$startRuleFunction = peg$startRuleFunctions[options.startRule];
  }
  function peg$literalExpectation(text, ignoreCase) {
    return { type: "literal", text, ignoreCase };
  }
  function peg$classExpectation(parts, inverted, ignoreCase) {
    return { type: "class", parts, inverted, ignoreCase };
  }
  function peg$endExpectation() {
    return { type: "end" };
  }
  function peg$otherExpectation(description) {
    return { type: "other", description };
  }
  function peg$computePosDetails(pos) {
    var details = peg$posDetailsCache[pos];
    var p;
    if (details) {
      return details;
    } else {
      if (pos >= peg$posDetailsCache.length) {
        p = peg$posDetailsCache.length - 1;
      } else {
        p = pos;
        while (!peg$posDetailsCache[--p]) {}
      }
      details = peg$posDetailsCache[p];
      details = {
        line: details.line,
        column: details.column
      };
      while (p < pos) {
        if (input.charCodeAt(p) === 10) {
          details.line++;
          details.column = 1;
        } else {
          details.column++;
        }
        p++;
      }
      peg$posDetailsCache[pos] = details;
      return details;
    }
  }
  function peg$computeLocation(startPos, endPos, offset) {
    var startPosDetails = peg$computePosDetails(startPos);
    var endPosDetails = peg$computePosDetails(endPos);
    var res = {
      source: peg$source,
      start: {
        offset: startPos,
        line: startPosDetails.line,
        column: startPosDetails.column
      },
      end: {
        offset: endPos,
        line: endPosDetails.line,
        column: endPosDetails.column
      }
    };
    return res;
  }
  function peg$fail(expected) {
    if (peg$currPos < peg$maxFailPos) {
      return;
    }
    if (peg$currPos > peg$maxFailPos) {
      peg$maxFailPos = peg$currPos;
      peg$maxFailExpected = [];
    }
    peg$maxFailExpected.push(expected);
  }
  function peg$buildStructuredError(expected, found, location) {
    return new peg$SyntaxError(peg$SyntaxError.buildMessage(expected, found), expected, found, location);
  }
  function peg$parsepgn() {
    var s0, s1, s2;
    s0 = peg$currPos;
    s1 = peg$parsetagPairSection();
    s2 = peg$parsemoveTextSection();
    s0 = peg$f0(s1, s2);
    return s0;
  }
  function peg$parsetagPairSection() {
    var s0, s1, s2;
    s0 = peg$currPos;
    s1 = [];
    s2 = peg$parsetagPair();
    while (s2 !== peg$FAILED) {
      s1.push(s2);
      s2 = peg$parsetagPair();
    }
    s2 = peg$parse_();
    s0 = peg$f1(s1);
    return s0;
  }
  function peg$parsetagPair() {
    var s0, s2, s4, s6, s7, s8, s10;
    peg$silentFails++;
    s0 = peg$currPos;
    peg$parse_();
    if (input.charCodeAt(peg$currPos) === 91) {
      s2 = peg$c0;
      peg$currPos++;
    } else {
      s2 = peg$FAILED;
      if (peg$silentFails === 0) {
        peg$fail(peg$e1);
      }
    }
    if (s2 !== peg$FAILED) {
      peg$parse_();
      s4 = peg$parsetagName();
      if (s4 !== peg$FAILED) {
        peg$parse_();
        if (input.charCodeAt(peg$currPos) === 34) {
          s6 = peg$c1;
          peg$currPos++;
        } else {
          s6 = peg$FAILED;
          if (peg$silentFails === 0) {
            peg$fail(peg$e2);
          }
        }
        if (s6 !== peg$FAILED) {
          s7 = peg$parsetagValue();
          if (input.charCodeAt(peg$currPos) === 34) {
            s8 = peg$c1;
            peg$currPos++;
          } else {
            s8 = peg$FAILED;
            if (peg$silentFails === 0) {
              peg$fail(peg$e2);
            }
          }
          if (s8 !== peg$FAILED) {
            peg$parse_();
            if (input.charCodeAt(peg$currPos) === 93) {
              s10 = peg$c2;
              peg$currPos++;
            } else {
              s10 = peg$FAILED;
              if (peg$silentFails === 0) {
                peg$fail(peg$e3);
              }
            }
            if (s10 !== peg$FAILED) {
              s0 = peg$f2(s4, s7);
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }
      } else {
        peg$currPos = s0;
        s0 = peg$FAILED;
      }
    } else {
      peg$currPos = s0;
      s0 = peg$FAILED;
    }
    peg$silentFails--;
    if (s0 === peg$FAILED) {
      if (peg$silentFails === 0) {
        peg$fail(peg$e0);
      }
    }
    return s0;
  }
  function peg$parsetagName() {
    var s0, s1, s2;
    peg$silentFails++;
    s0 = peg$currPos;
    s1 = [];
    s2 = input.charAt(peg$currPos);
    if (peg$r0.test(s2)) {
      peg$currPos++;
    } else {
      s2 = peg$FAILED;
      if (peg$silentFails === 0) {
        peg$fail(peg$e5);
      }
    }
    if (s2 !== peg$FAILED) {
      while (s2 !== peg$FAILED) {
        s1.push(s2);
        s2 = input.charAt(peg$currPos);
        if (peg$r0.test(s2)) {
          peg$currPos++;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) {
            peg$fail(peg$e5);
          }
        }
      }
    } else {
      s1 = peg$FAILED;
    }
    if (s1 !== peg$FAILED) {
      s0 = input.substring(s0, peg$currPos);
    } else {
      s0 = s1;
    }
    peg$silentFails--;
    if (s0 === peg$FAILED) {
      s1 = peg$FAILED;
      if (peg$silentFails === 0) {
        peg$fail(peg$e4);
      }
    }
    return s0;
  }
  function peg$parsetagValue() {
    var s0, s1, s2;
    peg$silentFails++;
    s0 = peg$currPos;
    s1 = [];
    s2 = input.charAt(peg$currPos);
    if (peg$r1.test(s2)) {
      peg$currPos++;
    } else {
      s2 = peg$FAILED;
      if (peg$silentFails === 0) {
        peg$fail(peg$e7);
      }
    }
    while (s2 !== peg$FAILED) {
      s1.push(s2);
      s2 = input.charAt(peg$currPos);
      if (peg$r1.test(s2)) {
        peg$currPos++;
      } else {
        s2 = peg$FAILED;
        if (peg$silentFails === 0) {
          peg$fail(peg$e7);
        }
      }
    }
    s0 = input.substring(s0, peg$currPos);
    peg$silentFails--;
    s1 = peg$FAILED;
    if (peg$silentFails === 0) {
      peg$fail(peg$e6);
    }
    return s0;
  }
  function peg$parsemoveTextSection() {
    var s0, s1, s3;
    s0 = peg$currPos;
    s1 = peg$parseline();
    peg$parse_();
    s3 = peg$parsegameTerminationMarker();
    if (s3 === peg$FAILED) {
      s3 = null;
    }
    peg$parse_();
    s0 = peg$f3(s1, s3);
    return s0;
  }
  function peg$parseline() {
    var s0, s1, s2, s3;
    s0 = peg$currPos;
    s1 = peg$parsecomment();
    if (s1 === peg$FAILED) {
      s1 = null;
    }
    s2 = [];
    s3 = peg$parsemove();
    while (s3 !== peg$FAILED) {
      s2.push(s3);
      s3 = peg$parsemove();
    }
    s0 = peg$f4(s1, s2);
    return s0;
  }
  function peg$parsemove() {
    var s0, s4, s5, s6, s7, s8, s9, s10;
    s0 = peg$currPos;
    peg$parse_();
    peg$parsemoveNumber();
    peg$parse_();
    s4 = peg$parsesan();
    if (s4 !== peg$FAILED) {
      s5 = peg$parsesuffixAnnotation();
      if (s5 === peg$FAILED) {
        s5 = null;
      }
      s6 = [];
      s7 = peg$parsenag();
      while (s7 !== peg$FAILED) {
        s6.push(s7);
        s7 = peg$parsenag();
      }
      s7 = peg$parse_();
      s8 = peg$parsecomment();
      if (s8 === peg$FAILED) {
        s8 = null;
      }
      s9 = [];
      s10 = peg$parsevariation();
      while (s10 !== peg$FAILED) {
        s9.push(s10);
        s10 = peg$parsevariation();
      }
      s0 = peg$f5(s4, s5, s6, s8, s9);
    } else {
      peg$currPos = s0;
      s0 = peg$FAILED;
    }
    return s0;
  }
  function peg$parsemoveNumber() {
    var s0, s1, s2, s3, s4, s5;
    peg$silentFails++;
    s0 = peg$currPos;
    s1 = [];
    s2 = input.charAt(peg$currPos);
    if (peg$r2.test(s2)) {
      peg$currPos++;
    } else {
      s2 = peg$FAILED;
      if (peg$silentFails === 0) {
        peg$fail(peg$e9);
      }
    }
    while (s2 !== peg$FAILED) {
      s1.push(s2);
      s2 = input.charAt(peg$currPos);
      if (peg$r2.test(s2)) {
        peg$currPos++;
      } else {
        s2 = peg$FAILED;
        if (peg$silentFails === 0) {
          peg$fail(peg$e9);
        }
      }
    }
    if (input.charCodeAt(peg$currPos) === 46) {
      s2 = peg$c3;
      peg$currPos++;
    } else {
      s2 = peg$FAILED;
      if (peg$silentFails === 0) {
        peg$fail(peg$e10);
      }
    }
    if (s2 !== peg$FAILED) {
      s3 = peg$parse_();
      s4 = [];
      s5 = input.charAt(peg$currPos);
      if (peg$r3.test(s5)) {
        peg$currPos++;
      } else {
        s5 = peg$FAILED;
        if (peg$silentFails === 0) {
          peg$fail(peg$e11);
        }
      }
      while (s5 !== peg$FAILED) {
        s4.push(s5);
        s5 = input.charAt(peg$currPos);
        if (peg$r3.test(s5)) {
          peg$currPos++;
        } else {
          s5 = peg$FAILED;
          if (peg$silentFails === 0) {
            peg$fail(peg$e11);
          }
        }
      }
      s1 = [s1, s2, s3, s4];
      s0 = s1;
    } else {
      peg$currPos = s0;
      s0 = peg$FAILED;
    }
    peg$silentFails--;
    if (s0 === peg$FAILED) {
      s1 = peg$FAILED;
      if (peg$silentFails === 0) {
        peg$fail(peg$e8);
      }
    }
    return s0;
  }
  function peg$parsesan() {
    var s0, s1, s2, s3, s4, s5;
    peg$silentFails++;
    s0 = peg$currPos;
    s1 = peg$currPos;
    if (input.substr(peg$currPos, 5) === peg$c4) {
      s2 = peg$c4;
      peg$currPos += 5;
    } else {
      s2 = peg$FAILED;
      if (peg$silentFails === 0) {
        peg$fail(peg$e13);
      }
    }
    if (s2 === peg$FAILED) {
      if (input.substr(peg$currPos, 3) === peg$c5) {
        s2 = peg$c5;
        peg$currPos += 3;
      } else {
        s2 = peg$FAILED;
        if (peg$silentFails === 0) {
          peg$fail(peg$e14);
        }
      }
      if (s2 === peg$FAILED) {
        if (input.substr(peg$currPos, 5) === peg$c6) {
          s2 = peg$c6;
          peg$currPos += 5;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) {
            peg$fail(peg$e15);
          }
        }
        if (s2 === peg$FAILED) {
          if (input.substr(peg$currPos, 3) === peg$c7) {
            s2 = peg$c7;
            peg$currPos += 3;
          } else {
            s2 = peg$FAILED;
            if (peg$silentFails === 0) {
              peg$fail(peg$e16);
            }
          }
          if (s2 === peg$FAILED) {
            s2 = peg$currPos;
            s3 = input.charAt(peg$currPos);
            if (peg$r0.test(s3)) {
              peg$currPos++;
            } else {
              s3 = peg$FAILED;
              if (peg$silentFails === 0) {
                peg$fail(peg$e5);
              }
            }
            if (s3 !== peg$FAILED) {
              s4 = [];
              s5 = input.charAt(peg$currPos);
              if (peg$r4.test(s5)) {
                peg$currPos++;
              } else {
                s5 = peg$FAILED;
                if (peg$silentFails === 0) {
                  peg$fail(peg$e17);
                }
              }
              if (s5 !== peg$FAILED) {
                while (s5 !== peg$FAILED) {
                  s4.push(s5);
                  s5 = input.charAt(peg$currPos);
                  if (peg$r4.test(s5)) {
                    peg$currPos++;
                  } else {
                    s5 = peg$FAILED;
                    if (peg$silentFails === 0) {
                      peg$fail(peg$e17);
                    }
                  }
                }
              } else {
                s4 = peg$FAILED;
              }
              if (s4 !== peg$FAILED) {
                s3 = [s3, s4];
                s2 = s3;
              } else {
                peg$currPos = s2;
                s2 = peg$FAILED;
              }
            } else {
              peg$currPos = s2;
              s2 = peg$FAILED;
            }
          }
        }
      }
    }
    if (s2 !== peg$FAILED) {
      s3 = input.charAt(peg$currPos);
      if (peg$r5.test(s3)) {
        peg$currPos++;
      } else {
        s3 = peg$FAILED;
        if (peg$silentFails === 0) {
          peg$fail(peg$e18);
        }
      }
      if (s3 === peg$FAILED) {
        s3 = null;
      }
      s2 = [s2, s3];
      s1 = s2;
    } else {
      peg$currPos = s1;
      s1 = peg$FAILED;
    }
    if (s1 !== peg$FAILED) {
      s0 = input.substring(s0, peg$currPos);
    } else {
      s0 = s1;
    }
    peg$silentFails--;
    if (s0 === peg$FAILED) {
      s1 = peg$FAILED;
      if (peg$silentFails === 0) {
        peg$fail(peg$e12);
      }
    }
    return s0;
  }
  function peg$parsesuffixAnnotation() {
    var s0, s1, s2;
    peg$silentFails++;
    s0 = peg$currPos;
    s1 = [];
    s2 = input.charAt(peg$currPos);
    if (peg$r6.test(s2)) {
      peg$currPos++;
    } else {
      s2 = peg$FAILED;
      if (peg$silentFails === 0) {
        peg$fail(peg$e20);
      }
    }
    while (s2 !== peg$FAILED) {
      s1.push(s2);
      if (s1.length >= 2) {
        s2 = peg$FAILED;
      } else {
        s2 = input.charAt(peg$currPos);
        if (peg$r6.test(s2)) {
          peg$currPos++;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) {
            peg$fail(peg$e20);
          }
        }
      }
    }
    if (s1.length < 1) {
      peg$currPos = s0;
      s0 = peg$FAILED;
    } else {
      s0 = s1;
    }
    peg$silentFails--;
    if (s0 === peg$FAILED) {
      s1 = peg$FAILED;
      if (peg$silentFails === 0) {
        peg$fail(peg$e19);
      }
    }
    return s0;
  }
  function peg$parsenag() {
    var s0, s2, s3, s4, s5;
    peg$silentFails++;
    s0 = peg$currPos;
    peg$parse_();
    if (input.charCodeAt(peg$currPos) === 36) {
      s2 = peg$c8;
      peg$currPos++;
    } else {
      s2 = peg$FAILED;
      if (peg$silentFails === 0) {
        peg$fail(peg$e22);
      }
    }
    if (s2 !== peg$FAILED) {
      s3 = peg$currPos;
      s4 = [];
      s5 = input.charAt(peg$currPos);
      if (peg$r2.test(s5)) {
        peg$currPos++;
      } else {
        s5 = peg$FAILED;
        if (peg$silentFails === 0) {
          peg$fail(peg$e9);
        }
      }
      if (s5 !== peg$FAILED) {
        while (s5 !== peg$FAILED) {
          s4.push(s5);
          s5 = input.charAt(peg$currPos);
          if (peg$r2.test(s5)) {
            peg$currPos++;
          } else {
            s5 = peg$FAILED;
            if (peg$silentFails === 0) {
              peg$fail(peg$e9);
            }
          }
        }
      } else {
        s4 = peg$FAILED;
      }
      if (s4 !== peg$FAILED) {
        s3 = input.substring(s3, peg$currPos);
      } else {
        s3 = s4;
      }
      if (s3 !== peg$FAILED) {
        s0 = peg$f6(s3);
      } else {
        peg$currPos = s0;
        s0 = peg$FAILED;
      }
    } else {
      peg$currPos = s0;
      s0 = peg$FAILED;
    }
    peg$silentFails--;
    if (s0 === peg$FAILED) {
      if (peg$silentFails === 0) {
        peg$fail(peg$e21);
      }
    }
    return s0;
  }
  function peg$parsecomment() {
    var s0;
    s0 = peg$parsebraceComment();
    if (s0 === peg$FAILED) {
      s0 = peg$parserestOfLineComment();
    }
    return s0;
  }
  function peg$parsebraceComment() {
    var s0, s1, s2, s3, s4;
    peg$silentFails++;
    s0 = peg$currPos;
    if (input.charCodeAt(peg$currPos) === 123) {
      s1 = peg$c9;
      peg$currPos++;
    } else {
      s1 = peg$FAILED;
      if (peg$silentFails === 0) {
        peg$fail(peg$e24);
      }
    }
    if (s1 !== peg$FAILED) {
      s2 = peg$currPos;
      s3 = [];
      s4 = input.charAt(peg$currPos);
      if (peg$r7.test(s4)) {
        peg$currPos++;
      } else {
        s4 = peg$FAILED;
        if (peg$silentFails === 0) {
          peg$fail(peg$e25);
        }
      }
      while (s4 !== peg$FAILED) {
        s3.push(s4);
        s4 = input.charAt(peg$currPos);
        if (peg$r7.test(s4)) {
          peg$currPos++;
        } else {
          s4 = peg$FAILED;
          if (peg$silentFails === 0) {
            peg$fail(peg$e25);
          }
        }
      }
      s2 = input.substring(s2, peg$currPos);
      if (input.charCodeAt(peg$currPos) === 125) {
        s3 = peg$c10;
        peg$currPos++;
      } else {
        s3 = peg$FAILED;
        if (peg$silentFails === 0) {
          peg$fail(peg$e26);
        }
      }
      if (s3 !== peg$FAILED) {
        s0 = peg$f7(s2);
      } else {
        peg$currPos = s0;
        s0 = peg$FAILED;
      }
    } else {
      peg$currPos = s0;
      s0 = peg$FAILED;
    }
    peg$silentFails--;
    if (s0 === peg$FAILED) {
      s1 = peg$FAILED;
      if (peg$silentFails === 0) {
        peg$fail(peg$e23);
      }
    }
    return s0;
  }
  function peg$parserestOfLineComment() {
    var s0, s1, s2, s3, s4;
    peg$silentFails++;
    s0 = peg$currPos;
    if (input.charCodeAt(peg$currPos) === 59) {
      s1 = peg$c11;
      peg$currPos++;
    } else {
      s1 = peg$FAILED;
      if (peg$silentFails === 0) {
        peg$fail(peg$e28);
      }
    }
    if (s1 !== peg$FAILED) {
      s2 = peg$currPos;
      s3 = [];
      s4 = input.charAt(peg$currPos);
      if (peg$r8.test(s4)) {
        peg$currPos++;
      } else {
        s4 = peg$FAILED;
        if (peg$silentFails === 0) {
          peg$fail(peg$e29);
        }
      }
      while (s4 !== peg$FAILED) {
        s3.push(s4);
        s4 = input.charAt(peg$currPos);
        if (peg$r8.test(s4)) {
          peg$currPos++;
        } else {
          s4 = peg$FAILED;
          if (peg$silentFails === 0) {
            peg$fail(peg$e29);
          }
        }
      }
      s2 = input.substring(s2, peg$currPos);
      s0 = peg$f8(s2);
    } else {
      peg$currPos = s0;
      s0 = peg$FAILED;
    }
    peg$silentFails--;
    if (s0 === peg$FAILED) {
      s1 = peg$FAILED;
      if (peg$silentFails === 0) {
        peg$fail(peg$e27);
      }
    }
    return s0;
  }
  function peg$parsevariation() {
    var s0, s2, s3, s5;
    peg$silentFails++;
    s0 = peg$currPos;
    peg$parse_();
    if (input.charCodeAt(peg$currPos) === 40) {
      s2 = peg$c12;
      peg$currPos++;
    } else {
      s2 = peg$FAILED;
      if (peg$silentFails === 0) {
        peg$fail(peg$e31);
      }
    }
    if (s2 !== peg$FAILED) {
      s3 = peg$parseline();
      if (s3 !== peg$FAILED) {
        peg$parse_();
        if (input.charCodeAt(peg$currPos) === 41) {
          s5 = peg$c13;
          peg$currPos++;
        } else {
          s5 = peg$FAILED;
          if (peg$silentFails === 0) {
            peg$fail(peg$e32);
          }
        }
        if (s5 !== peg$FAILED) {
          s0 = peg$f9(s3);
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }
      } else {
        peg$currPos = s0;
        s0 = peg$FAILED;
      }
    } else {
      peg$currPos = s0;
      s0 = peg$FAILED;
    }
    peg$silentFails--;
    if (s0 === peg$FAILED) {
      if (peg$silentFails === 0) {
        peg$fail(peg$e30);
      }
    }
    return s0;
  }
  function peg$parsegameTerminationMarker() {
    var s0, s1, s3;
    peg$silentFails++;
    s0 = peg$currPos;
    if (input.substr(peg$currPos, 3) === peg$c14) {
      s1 = peg$c14;
      peg$currPos += 3;
    } else {
      s1 = peg$FAILED;
      if (peg$silentFails === 0) {
        peg$fail(peg$e34);
      }
    }
    if (s1 === peg$FAILED) {
      if (input.substr(peg$currPos, 3) === peg$c15) {
        s1 = peg$c15;
        peg$currPos += 3;
      } else {
        s1 = peg$FAILED;
        if (peg$silentFails === 0) {
          peg$fail(peg$e35);
        }
      }
      if (s1 === peg$FAILED) {
        if (input.substr(peg$currPos, 7) === peg$c16) {
          s1 = peg$c16;
          peg$currPos += 7;
        } else {
          s1 = peg$FAILED;
          if (peg$silentFails === 0) {
            peg$fail(peg$e36);
          }
        }
        if (s1 === peg$FAILED) {
          if (input.charCodeAt(peg$currPos) === 42) {
            s1 = peg$c17;
            peg$currPos++;
          } else {
            s1 = peg$FAILED;
            if (peg$silentFails === 0) {
              peg$fail(peg$e37);
            }
          }
        }
      }
    }
    if (s1 !== peg$FAILED) {
      peg$parse_();
      s3 = peg$parsecomment();
      if (s3 === peg$FAILED) {
        s3 = null;
      }
      s0 = peg$f10(s1, s3);
    } else {
      peg$currPos = s0;
      s0 = peg$FAILED;
    }
    peg$silentFails--;
    if (s0 === peg$FAILED) {
      s1 = peg$FAILED;
      if (peg$silentFails === 0) {
        peg$fail(peg$e33);
      }
    }
    return s0;
  }
  function peg$parse_() {
    var s0, s1;
    peg$silentFails++;
    s0 = [];
    s1 = input.charAt(peg$currPos);
    if (peg$r9.test(s1)) {
      peg$currPos++;
    } else {
      s1 = peg$FAILED;
      if (peg$silentFails === 0) {
        peg$fail(peg$e39);
      }
    }
    while (s1 !== peg$FAILED) {
      s0.push(s1);
      s1 = input.charAt(peg$currPos);
      if (peg$r9.test(s1)) {
        peg$currPos++;
      } else {
        s1 = peg$FAILED;
        if (peg$silentFails === 0) {
          peg$fail(peg$e39);
        }
      }
    }
    peg$silentFails--;
    s1 = peg$FAILED;
    if (peg$silentFails === 0) {
      peg$fail(peg$e38);
    }
    return s0;
  }
  peg$result = peg$startRuleFunction();
  if (options.peg$library) {
    return {
      peg$result,
      peg$currPos,
      peg$FAILED,
      peg$maxFailExpected,
      peg$maxFailPos
    };
  }
  if (peg$result !== peg$FAILED && peg$currPos === input.length) {
    return peg$result;
  } else {
    if (peg$result !== peg$FAILED && peg$currPos < input.length) {
      peg$fail(peg$endExpectation());
    }
    throw peg$buildStructuredError(peg$maxFailExpected, peg$maxFailPos < input.length ? input.charAt(peg$maxFailPos) : null, peg$maxFailPos < input.length ? peg$computeLocation(peg$maxFailPos, peg$maxFailPos + 1) : peg$computeLocation(peg$maxFailPos, peg$maxFailPos));
  }
}
var MASK64 = 0xffffffffffffffffn;
function rotl(x, k) {
  return (x << k | x >> 64n - k) & 0xffffffffffffffffn;
}
function wrappingMul(x, y) {
  return x * y & MASK64;
}
function xoroshiro128(state) {
  return function() {
    let s0 = BigInt(state & MASK64);
    let s1 = BigInt(state >> 64n & MASK64);
    const result = wrappingMul(rotl(wrappingMul(s0, 5n), 7n), 9n);
    s1 ^= s0;
    s0 = (rotl(s0, 24n) ^ s1 ^ s1 << 16n) & MASK64;
    s1 = rotl(s1, 37n);
    state = s1 << 64n | s0;
    return result;
  };
}
var rand = xoroshiro128(0xa187eb39cdcaed8f31c4b365b102e01en);
var PIECE_KEYS = Array.from({ length: 2 }, () => Array.from({ length: 6 }, () => Array.from({ length: 128 }, () => rand())));
var EP_KEYS = Array.from({ length: 8 }, () => rand());
var CASTLING_KEYS = Array.from({ length: 16 }, () => rand());
var SIDE_KEY = rand();
var WHITE = "w";
var BLACK = "b";
var PAWN = "p";
var KNIGHT = "n";
var BISHOP = "b";
var ROOK = "r";
var QUEEN = "q";
var KING = "k";
var DEFAULT_POSITION = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

class Move {
  color;
  from;
  to;
  piece;
  captured;
  promotion;
  flags;
  san;
  lan;
  before;
  after;
  constructor(chess, internal) {
    const { color, piece, from, to, flags, captured, promotion } = internal;
    const fromAlgebraic = algebraic(from);
    const toAlgebraic = algebraic(to);
    this.color = color;
    this.piece = piece;
    this.from = fromAlgebraic;
    this.to = toAlgebraic;
    this.san = chess["_moveToSan"](internal, chess["_moves"]({ legal: true }));
    this.lan = fromAlgebraic + toAlgebraic;
    this.before = chess.fen();
    chess["_makeMove"](internal);
    this.after = chess.fen();
    chess["_undoMove"]();
    this.flags = "";
    for (const flag in BITS) {
      if (BITS[flag] & flags) {
        this.flags += FLAGS[flag];
      }
    }
    if (captured) {
      this.captured = captured;
    }
    if (promotion) {
      this.promotion = promotion;
      this.lan += promotion;
    }
  }
  isCapture() {
    return this.flags.indexOf(FLAGS["CAPTURE"]) > -1;
  }
  isPromotion() {
    return this.flags.indexOf(FLAGS["PROMOTION"]) > -1;
  }
  isEnPassant() {
    return this.flags.indexOf(FLAGS["EP_CAPTURE"]) > -1;
  }
  isKingsideCastle() {
    return this.flags.indexOf(FLAGS["KSIDE_CASTLE"]) > -1;
  }
  isQueensideCastle() {
    return this.flags.indexOf(FLAGS["QSIDE_CASTLE"]) > -1;
  }
  isBigPawn() {
    return this.flags.indexOf(FLAGS["BIG_PAWN"]) > -1;
  }
}
var EMPTY = -1;
var FLAGS = {
  NORMAL: "n",
  CAPTURE: "c",
  BIG_PAWN: "b",
  EP_CAPTURE: "e",
  PROMOTION: "p",
  KSIDE_CASTLE: "k",
  QSIDE_CASTLE: "q",
  NULL_MOVE: "-"
};
var BITS = {
  NORMAL: 1,
  CAPTURE: 2,
  BIG_PAWN: 4,
  EP_CAPTURE: 8,
  PROMOTION: 16,
  KSIDE_CASTLE: 32,
  QSIDE_CASTLE: 64,
  NULL_MOVE: 128
};
var SEVEN_TAG_ROSTER = {
  Event: "?",
  Site: "?",
  Date: "????.??.??",
  Round: "?",
  White: "?",
  Black: "?",
  Result: "*"
};
var SUPLEMENTAL_TAGS = {
  WhiteTitle: null,
  BlackTitle: null,
  WhiteElo: null,
  BlackElo: null,
  WhiteUSCF: null,
  BlackUSCF: null,
  WhiteNA: null,
  BlackNA: null,
  WhiteType: null,
  BlackType: null,
  EventDate: null,
  EventSponsor: null,
  Section: null,
  Stage: null,
  Board: null,
  Opening: null,
  Variation: null,
  SubVariation: null,
  ECO: null,
  NIC: null,
  Time: null,
  UTCTime: null,
  UTCDate: null,
  TimeControl: null,
  SetUp: null,
  FEN: null,
  Termination: null,
  Annotator: null,
  Mode: null,
  PlyCount: null
};
var HEADER_TEMPLATE = {
  ...SEVEN_TAG_ROSTER,
  ...SUPLEMENTAL_TAGS
};
var Ox88 = {
  a8: 0,
  b8: 1,
  c8: 2,
  d8: 3,
  e8: 4,
  f8: 5,
  g8: 6,
  h8: 7,
  a7: 16,
  b7: 17,
  c7: 18,
  d7: 19,
  e7: 20,
  f7: 21,
  g7: 22,
  h7: 23,
  a6: 32,
  b6: 33,
  c6: 34,
  d6: 35,
  e6: 36,
  f6: 37,
  g6: 38,
  h6: 39,
  a5: 48,
  b5: 49,
  c5: 50,
  d5: 51,
  e5: 52,
  f5: 53,
  g5: 54,
  h5: 55,
  a4: 64,
  b4: 65,
  c4: 66,
  d4: 67,
  e4: 68,
  f4: 69,
  g4: 70,
  h4: 71,
  a3: 80,
  b3: 81,
  c3: 82,
  d3: 83,
  e3: 84,
  f3: 85,
  g3: 86,
  h3: 87,
  a2: 96,
  b2: 97,
  c2: 98,
  d2: 99,
  e2: 100,
  f2: 101,
  g2: 102,
  h2: 103,
  a1: 112,
  b1: 113,
  c1: 114,
  d1: 115,
  e1: 116,
  f1: 117,
  g1: 118,
  h1: 119
};
var PAWN_OFFSETS = {
  b: [16, 32, 17, 15],
  w: [-16, -32, -17, -15]
};
var PIECE_OFFSETS = {
  n: [-18, -33, -31, -14, 18, 33, 31, 14],
  b: [-17, -15, 17, 15],
  r: [-16, 1, 16, -1],
  q: [-17, -16, -15, 1, 17, 16, 15, -1],
  k: [-17, -16, -15, 1, 17, 16, 15, -1]
};
var ATTACKS = [
  20,
  0,
  0,
  0,
  0,
  0,
  0,
  24,
  0,
  0,
  0,
  0,
  0,
  0,
  20,
  0,
  0,
  20,
  0,
  0,
  0,
  0,
  0,
  24,
  0,
  0,
  0,
  0,
  0,
  20,
  0,
  0,
  0,
  0,
  20,
  0,
  0,
  0,
  0,
  24,
  0,
  0,
  0,
  0,
  20,
  0,
  0,
  0,
  0,
  0,
  0,
  20,
  0,
  0,
  0,
  24,
  0,
  0,
  0,
  20,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  20,
  0,
  0,
  24,
  0,
  0,
  20,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  20,
  2,
  24,
  2,
  20,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  2,
  53,
  56,
  53,
  2,
  0,
  0,
  0,
  0,
  0,
  0,
  24,
  24,
  24,
  24,
  24,
  24,
  56,
  0,
  56,
  24,
  24,
  24,
  24,
  24,
  24,
  0,
  0,
  0,
  0,
  0,
  0,
  2,
  53,
  56,
  53,
  2,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  20,
  2,
  24,
  2,
  20,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  20,
  0,
  0,
  24,
  0,
  0,
  20,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  20,
  0,
  0,
  0,
  24,
  0,
  0,
  0,
  20,
  0,
  0,
  0,
  0,
  0,
  0,
  20,
  0,
  0,
  0,
  0,
  24,
  0,
  0,
  0,
  0,
  20,
  0,
  0,
  0,
  0,
  20,
  0,
  0,
  0,
  0,
  0,
  24,
  0,
  0,
  0,
  0,
  0,
  20,
  0,
  0,
  20,
  0,
  0,
  0,
  0,
  0,
  0,
  24,
  0,
  0,
  0,
  0,
  0,
  0,
  20
];
var RAYS = [
  17,
  0,
  0,
  0,
  0,
  0,
  0,
  16,
  0,
  0,
  0,
  0,
  0,
  0,
  15,
  0,
  0,
  17,
  0,
  0,
  0,
  0,
  0,
  16,
  0,
  0,
  0,
  0,
  0,
  15,
  0,
  0,
  0,
  0,
  17,
  0,
  0,
  0,
  0,
  16,
  0,
  0,
  0,
  0,
  15,
  0,
  0,
  0,
  0,
  0,
  0,
  17,
  0,
  0,
  0,
  16,
  0,
  0,
  0,
  15,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  17,
  0,
  0,
  16,
  0,
  0,
  15,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  17,
  0,
  16,
  0,
  15,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  17,
  16,
  15,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  0,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  -15,
  -16,
  -17,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  -15,
  0,
  -16,
  0,
  -17,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  -15,
  0,
  0,
  -16,
  0,
  0,
  -17,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  -15,
  0,
  0,
  0,
  -16,
  0,
  0,
  0,
  -17,
  0,
  0,
  0,
  0,
  0,
  0,
  -15,
  0,
  0,
  0,
  0,
  -16,
  0,
  0,
  0,
  0,
  -17,
  0,
  0,
  0,
  0,
  -15,
  0,
  0,
  0,
  0,
  0,
  -16,
  0,
  0,
  0,
  0,
  0,
  -17,
  0,
  0,
  -15,
  0,
  0,
  0,
  0,
  0,
  0,
  -16,
  0,
  0,
  0,
  0,
  0,
  0,
  -17
];
var PIECE_MASKS = { p: 1, n: 2, b: 4, r: 8, q: 16, k: 32 };
var SYMBOLS = "pnbrqkPNBRQK";
var PROMOTIONS = [KNIGHT, BISHOP, ROOK, QUEEN];
var RANK_1 = 7;
var RANK_2 = 6;
var RANK_7 = 1;
var RANK_8 = 0;
var SIDES = {
  [KING]: BITS.KSIDE_CASTLE,
  [QUEEN]: BITS.QSIDE_CASTLE
};
var ROOKS = {
  w: [
    { square: Ox88.a1, flag: BITS.QSIDE_CASTLE },
    { square: Ox88.h1, flag: BITS.KSIDE_CASTLE }
  ],
  b: [
    { square: Ox88.a8, flag: BITS.QSIDE_CASTLE },
    { square: Ox88.h8, flag: BITS.KSIDE_CASTLE }
  ]
};
var SECOND_RANK = { b: RANK_7, w: RANK_2 };
var SAN_NULLMOVE = "--";
function rank(square) {
  return square >> 4;
}
function file(square) {
  return square & 15;
}
function isDigit(c) {
  return "0123456789".indexOf(c) !== -1;
}
function algebraic(square) {
  const f = file(square);
  const r = rank(square);
  return "abcdefgh".substring(f, f + 1) + "87654321".substring(r, r + 1);
}
function swapColor(color) {
  return color === WHITE ? BLACK : WHITE;
}
function validateFen(fen) {
  const tokens = fen.split(/\s+/);
  if (tokens.length !== 6) {
    return {
      ok: false,
      error: "Invalid FEN: must contain six space-delimited fields"
    };
  }
  const moveNumber = parseInt(tokens[5], 10);
  if (isNaN(moveNumber) || moveNumber <= 0) {
    return {
      ok: false,
      error: "Invalid FEN: move number must be a positive integer"
    };
  }
  const halfMoves = parseInt(tokens[4], 10);
  if (isNaN(halfMoves) || halfMoves < 0) {
    return {
      ok: false,
      error: "Invalid FEN: half move counter number must be a non-negative integer"
    };
  }
  if (!/^(-|[abcdefgh][36])$/.test(tokens[3])) {
    return { ok: false, error: "Invalid FEN: en-passant square is invalid" };
  }
  if (/[^kKqQ-]/.test(tokens[2])) {
    return { ok: false, error: "Invalid FEN: castling availability is invalid" };
  }
  if (!/^(w|b)$/.test(tokens[1])) {
    return { ok: false, error: "Invalid FEN: side-to-move is invalid" };
  }
  const rows = tokens[0].split("/");
  if (rows.length !== 8) {
    return {
      ok: false,
      error: "Invalid FEN: piece data does not contain 8 '/'-delimited rows"
    };
  }
  for (let i = 0;i < rows.length; i++) {
    let sumFields = 0;
    let previousWasNumber = false;
    for (let k = 0;k < rows[i].length; k++) {
      if (isDigit(rows[i][k])) {
        if (previousWasNumber) {
          return {
            ok: false,
            error: "Invalid FEN: piece data is invalid (consecutive number)"
          };
        }
        sumFields += parseInt(rows[i][k], 10);
        previousWasNumber = true;
      } else {
        if (!/^[prnbqkPRNBQK]$/.test(rows[i][k])) {
          return {
            ok: false,
            error: "Invalid FEN: piece data is invalid (invalid piece)"
          };
        }
        sumFields += 1;
        previousWasNumber = false;
      }
    }
    if (sumFields !== 8) {
      return {
        ok: false,
        error: "Invalid FEN: piece data is invalid (too many squares in rank)"
      };
    }
  }
  if (tokens[3][1] == "3" && tokens[1] == "w" || tokens[3][1] == "6" && tokens[1] == "b") {
    return { ok: false, error: "Invalid FEN: illegal en-passant square" };
  }
  const kings = [
    { color: "white", regex: /K/g },
    { color: "black", regex: /k/g }
  ];
  for (const { color, regex } of kings) {
    if (!regex.test(tokens[0])) {
      return { ok: false, error: `Invalid FEN: missing ${color} king` };
    }
    if ((tokens[0].match(regex) || []).length > 1) {
      return { ok: false, error: `Invalid FEN: too many ${color} kings` };
    }
  }
  if (Array.from(rows[0] + rows[7]).some((char) => char.toUpperCase() === "P")) {
    return {
      ok: false,
      error: "Invalid FEN: some pawns are on the edge rows"
    };
  }
  return { ok: true };
}
function getDisambiguator(move, moves) {
  const from = move.from;
  const to = move.to;
  const piece = move.piece;
  let ambiguities = 0;
  let sameRank = 0;
  let sameFile = 0;
  for (let i = 0, len = moves.length;i < len; i++) {
    const ambigFrom = moves[i].from;
    const ambigTo = moves[i].to;
    const ambigPiece = moves[i].piece;
    if (piece === ambigPiece && from !== ambigFrom && to === ambigTo) {
      ambiguities++;
      if (rank(from) === rank(ambigFrom)) {
        sameRank++;
      }
      if (file(from) === file(ambigFrom)) {
        sameFile++;
      }
    }
  }
  if (ambiguities > 0) {
    if (sameRank > 0 && sameFile > 0) {
      return algebraic(from);
    } else if (sameFile > 0) {
      return algebraic(from).charAt(1);
    } else {
      return algebraic(from).charAt(0);
    }
  }
  return "";
}
function addMove(moves, color, from, to, piece, captured = undefined, flags = BITS.NORMAL) {
  const r = rank(to);
  if (piece === PAWN && (r === RANK_1 || r === RANK_8)) {
    for (let i = 0;i < PROMOTIONS.length; i++) {
      const promotion = PROMOTIONS[i];
      moves.push({
        color,
        from,
        to,
        piece,
        captured,
        promotion,
        flags: flags | BITS.PROMOTION
      });
    }
  } else {
    moves.push({
      color,
      from,
      to,
      piece,
      captured,
      flags
    });
  }
}
function inferPieceType(san) {
  let pieceType = san.charAt(0);
  if (pieceType >= "a" && pieceType <= "h") {
    const matches = san.match(/[a-h]\d.*[a-h]\d/);
    if (matches) {
      return;
    }
    return PAWN;
  }
  pieceType = pieceType.toLowerCase();
  if (pieceType === "o") {
    return KING;
  }
  return pieceType;
}
function strippedSan(move) {
  return move.replace(/=/, "").replace(/[+#]?[?!]*$/, "");
}

class Chess {
  _board = new Array(128);
  _turn = WHITE;
  _header = {};
  _kings = { w: EMPTY, b: EMPTY };
  _epSquare = -1;
  _halfMoves = 0;
  _moveNumber = 0;
  _history = [];
  _comments = {};
  _castling = { w: 0, b: 0 };
  _hash = 0n;
  _positionCount = new Map;
  constructor(fen = DEFAULT_POSITION, { skipValidation = false } = {}) {
    this.load(fen, { skipValidation });
  }
  clear({ preserveHeaders = false } = {}) {
    this._board = new Array(128);
    this._kings = { w: EMPTY, b: EMPTY };
    this._turn = WHITE;
    this._castling = { w: 0, b: 0 };
    this._epSquare = EMPTY;
    this._halfMoves = 0;
    this._moveNumber = 1;
    this._history = [];
    this._comments = {};
    this._header = preserveHeaders ? this._header : { ...HEADER_TEMPLATE };
    this._hash = this._computeHash();
    this._positionCount = new Map;
    this._header["SetUp"] = null;
    this._header["FEN"] = null;
  }
  load(fen, { skipValidation = false, preserveHeaders = false } = {}) {
    let tokens = fen.split(/\s+/);
    if (tokens.length >= 2 && tokens.length < 6) {
      const adjustments = ["-", "-", "0", "1"];
      fen = tokens.concat(adjustments.slice(-(6 - tokens.length))).join(" ");
    }
    tokens = fen.split(/\s+/);
    if (!skipValidation) {
      const { ok, error } = validateFen(fen);
      if (!ok) {
        throw new Error(error);
      }
    }
    const position = tokens[0];
    let square = 0;
    this.clear({ preserveHeaders });
    for (let i = 0;i < position.length; i++) {
      const piece = position.charAt(i);
      if (piece === "/") {
        square += 8;
      } else if (isDigit(piece)) {
        square += parseInt(piece, 10);
      } else {
        const color = piece < "a" ? WHITE : BLACK;
        this._put({ type: piece.toLowerCase(), color }, algebraic(square));
        square++;
      }
    }
    this._turn = tokens[1];
    if (tokens[2].indexOf("K") > -1) {
      this._castling.w |= BITS.KSIDE_CASTLE;
    }
    if (tokens[2].indexOf("Q") > -1) {
      this._castling.w |= BITS.QSIDE_CASTLE;
    }
    if (tokens[2].indexOf("k") > -1) {
      this._castling.b |= BITS.KSIDE_CASTLE;
    }
    if (tokens[2].indexOf("q") > -1) {
      this._castling.b |= BITS.QSIDE_CASTLE;
    }
    this._epSquare = tokens[3] === "-" ? EMPTY : Ox88[tokens[3]];
    this._halfMoves = parseInt(tokens[4], 10);
    this._moveNumber = parseInt(tokens[5], 10);
    this._hash = this._computeHash();
    this._updateSetup(fen);
    this._incPositionCount();
  }
  fen({ forceEnpassantSquare = false } = {}) {
    let empty = 0;
    let fen = "";
    for (let i = Ox88.a8;i <= Ox88.h1; i++) {
      if (this._board[i]) {
        if (empty > 0) {
          fen += empty;
          empty = 0;
        }
        const { color, type: piece } = this._board[i];
        fen += color === WHITE ? piece.toUpperCase() : piece.toLowerCase();
      } else {
        empty++;
      }
      if (i + 1 & 136) {
        if (empty > 0) {
          fen += empty;
        }
        if (i !== Ox88.h1) {
          fen += "/";
        }
        empty = 0;
        i += 8;
      }
    }
    let castling = "";
    if (this._castling[WHITE] & BITS.KSIDE_CASTLE) {
      castling += "K";
    }
    if (this._castling[WHITE] & BITS.QSIDE_CASTLE) {
      castling += "Q";
    }
    if (this._castling[BLACK] & BITS.KSIDE_CASTLE) {
      castling += "k";
    }
    if (this._castling[BLACK] & BITS.QSIDE_CASTLE) {
      castling += "q";
    }
    castling = castling || "-";
    let epSquare = "-";
    if (this._epSquare !== EMPTY) {
      if (forceEnpassantSquare) {
        epSquare = algebraic(this._epSquare);
      } else {
        const bigPawnSquare = this._epSquare + (this._turn === WHITE ? 16 : -16);
        const squares = [bigPawnSquare + 1, bigPawnSquare - 1];
        for (const square of squares) {
          if (square & 136) {
            continue;
          }
          const color = this._turn;
          if (this._board[square]?.color === color && this._board[square]?.type === PAWN) {
            this._makeMove({
              color,
              from: square,
              to: this._epSquare,
              piece: PAWN,
              captured: PAWN,
              flags: BITS.EP_CAPTURE
            });
            const isLegal = !this._isKingAttacked(color);
            this._undoMove();
            if (isLegal) {
              epSquare = algebraic(this._epSquare);
              break;
            }
          }
        }
      }
    }
    return [
      fen,
      this._turn,
      castling,
      epSquare,
      this._halfMoves,
      this._moveNumber
    ].join(" ");
  }
  _pieceKey(i) {
    if (!this._board[i]) {
      return 0n;
    }
    const { color, type } = this._board[i];
    const colorIndex = {
      w: 0,
      b: 1
    }[color];
    const typeIndex = {
      p: 0,
      n: 1,
      b: 2,
      r: 3,
      q: 4,
      k: 5
    }[type];
    return PIECE_KEYS[colorIndex][typeIndex][i];
  }
  _epKey() {
    return this._epSquare === EMPTY ? 0n : EP_KEYS[this._epSquare & 7];
  }
  _castlingKey() {
    const index = this._castling.w >> 5 | this._castling.b >> 3;
    return CASTLING_KEYS[index];
  }
  _computeHash() {
    let hash = 0n;
    for (let i = Ox88.a8;i <= Ox88.h1; i++) {
      if (i & 136) {
        i += 7;
        continue;
      }
      if (this._board[i]) {
        hash ^= this._pieceKey(i);
      }
    }
    hash ^= this._epKey();
    hash ^= this._castlingKey();
    if (this._turn === "b") {
      hash ^= SIDE_KEY;
    }
    return hash;
  }
  _updateSetup(fen) {
    if (this._history.length > 0)
      return;
    if (fen !== DEFAULT_POSITION) {
      this._header["SetUp"] = "1";
      this._header["FEN"] = fen;
    } else {
      this._header["SetUp"] = null;
      this._header["FEN"] = null;
    }
  }
  reset() {
    this.load(DEFAULT_POSITION);
  }
  get(square) {
    return this._board[Ox88[square]];
  }
  findPiece(piece) {
    const squares = [];
    for (let i = Ox88.a8;i <= Ox88.h1; i++) {
      if (i & 136) {
        i += 7;
        continue;
      }
      if (!this._board[i] || this._board[i]?.color !== piece.color) {
        continue;
      }
      if (this._board[i].color === piece.color && this._board[i].type === piece.type) {
        squares.push(algebraic(i));
      }
    }
    return squares;
  }
  put({ type, color }, square) {
    if (this._put({ type, color }, square)) {
      this._updateCastlingRights();
      this._updateEnPassantSquare();
      this._updateSetup(this.fen());
      return true;
    }
    return false;
  }
  _set(sq, piece) {
    this._hash ^= this._pieceKey(sq);
    this._board[sq] = piece;
    this._hash ^= this._pieceKey(sq);
  }
  _put({ type, color }, square) {
    if (SYMBOLS.indexOf(type.toLowerCase()) === -1) {
      return false;
    }
    if (!(square in Ox88)) {
      return false;
    }
    const sq = Ox88[square];
    if (type == KING && !(this._kings[color] == EMPTY || this._kings[color] == sq)) {
      return false;
    }
    const currentPieceOnSquare = this._board[sq];
    if (currentPieceOnSquare && currentPieceOnSquare.type === KING) {
      this._kings[currentPieceOnSquare.color] = EMPTY;
    }
    this._set(sq, { type, color });
    if (type === KING) {
      this._kings[color] = sq;
    }
    return true;
  }
  _clear(sq) {
    this._hash ^= this._pieceKey(sq);
    delete this._board[sq];
  }
  remove(square) {
    const piece = this.get(square);
    this._clear(Ox88[square]);
    if (piece && piece.type === KING) {
      this._kings[piece.color] = EMPTY;
    }
    this._updateCastlingRights();
    this._updateEnPassantSquare();
    this._updateSetup(this.fen());
    return piece;
  }
  _updateCastlingRights() {
    this._hash ^= this._castlingKey();
    const whiteKingInPlace = this._board[Ox88.e1]?.type === KING && this._board[Ox88.e1]?.color === WHITE;
    const blackKingInPlace = this._board[Ox88.e8]?.type === KING && this._board[Ox88.e8]?.color === BLACK;
    if (!whiteKingInPlace || this._board[Ox88.a1]?.type !== ROOK || this._board[Ox88.a1]?.color !== WHITE) {
      this._castling.w &= -65;
    }
    if (!whiteKingInPlace || this._board[Ox88.h1]?.type !== ROOK || this._board[Ox88.h1]?.color !== WHITE) {
      this._castling.w &= -33;
    }
    if (!blackKingInPlace || this._board[Ox88.a8]?.type !== ROOK || this._board[Ox88.a8]?.color !== BLACK) {
      this._castling.b &= -65;
    }
    if (!blackKingInPlace || this._board[Ox88.h8]?.type !== ROOK || this._board[Ox88.h8]?.color !== BLACK) {
      this._castling.b &= -33;
    }
    this._hash ^= this._castlingKey();
  }
  _updateEnPassantSquare() {
    if (this._epSquare === EMPTY) {
      return;
    }
    const startSquare = this._epSquare + (this._turn === WHITE ? -16 : 16);
    const currentSquare = this._epSquare + (this._turn === WHITE ? 16 : -16);
    const attackers = [currentSquare + 1, currentSquare - 1];
    if (this._board[startSquare] !== null || this._board[this._epSquare] !== null || this._board[currentSquare]?.color !== swapColor(this._turn) || this._board[currentSquare]?.type !== PAWN) {
      this._hash ^= this._epKey();
      this._epSquare = EMPTY;
      return;
    }
    const canCapture = (square) => !(square & 136) && this._board[square]?.color === this._turn && this._board[square]?.type === PAWN;
    if (!attackers.some(canCapture)) {
      this._hash ^= this._epKey();
      this._epSquare = EMPTY;
    }
  }
  _attacked(color, square, verbose) {
    const attackers = [];
    for (let i = Ox88.a8;i <= Ox88.h1; i++) {
      if (i & 136) {
        i += 7;
        continue;
      }
      if (this._board[i] === undefined || this._board[i].color !== color) {
        continue;
      }
      const piece = this._board[i];
      const difference = i - square;
      if (difference === 0) {
        continue;
      }
      const index = difference + 119;
      if (ATTACKS[index] & PIECE_MASKS[piece.type]) {
        if (piece.type === PAWN) {
          if (difference > 0 && piece.color === WHITE || difference <= 0 && piece.color === BLACK) {
            if (!verbose) {
              return true;
            } else {
              attackers.push(algebraic(i));
            }
          }
          continue;
        }
        if (piece.type === "n" || piece.type === "k") {
          if (!verbose) {
            return true;
          } else {
            attackers.push(algebraic(i));
            continue;
          }
        }
        const offset = RAYS[index];
        let j = i + offset;
        let blocked = false;
        while (j !== square) {
          if (this._board[j] != null) {
            blocked = true;
            break;
          }
          j += offset;
        }
        if (!blocked) {
          if (!verbose) {
            return true;
          } else {
            attackers.push(algebraic(i));
            continue;
          }
        }
      }
    }
    if (verbose) {
      return attackers;
    } else {
      return false;
    }
  }
  attackers(square, attackedBy) {
    if (!attackedBy) {
      return this._attacked(this._turn, Ox88[square], true);
    } else {
      return this._attacked(attackedBy, Ox88[square], true);
    }
  }
  _isKingAttacked(color) {
    const square = this._kings[color];
    return square === -1 ? false : this._attacked(swapColor(color), square);
  }
  hash() {
    return this._hash.toString(16);
  }
  isAttacked(square, attackedBy) {
    return this._attacked(attackedBy, Ox88[square]);
  }
  isCheck() {
    return this._isKingAttacked(this._turn);
  }
  inCheck() {
    return this.isCheck();
  }
  isCheckmate() {
    return this.isCheck() && this._moves().length === 0;
  }
  isStalemate() {
    return !this.isCheck() && this._moves().length === 0;
  }
  isInsufficientMaterial() {
    const pieces = {
      b: 0,
      n: 0,
      r: 0,
      q: 0,
      k: 0,
      p: 0
    };
    const bishops = [];
    let numPieces = 0;
    let squareColor = 0;
    for (let i = Ox88.a8;i <= Ox88.h1; i++) {
      squareColor = (squareColor + 1) % 2;
      if (i & 136) {
        i += 7;
        continue;
      }
      const piece = this._board[i];
      if (piece) {
        pieces[piece.type] = piece.type in pieces ? pieces[piece.type] + 1 : 1;
        if (piece.type === BISHOP) {
          bishops.push(squareColor);
        }
        numPieces++;
      }
    }
    if (numPieces === 2) {
      return true;
    } else if (numPieces === 3 && (pieces[BISHOP] === 1 || pieces[KNIGHT] === 1)) {
      return true;
    } else if (numPieces === pieces[BISHOP] + 2) {
      let sum = 0;
      const len = bishops.length;
      for (let i = 0;i < len; i++) {
        sum += bishops[i];
      }
      if (sum === 0 || sum === len) {
        return true;
      }
    }
    return false;
  }
  isThreefoldRepetition() {
    return this._getPositionCount(this._hash) >= 3;
  }
  isDrawByFiftyMoves() {
    return this._halfMoves >= 100;
  }
  isDraw() {
    return this.isDrawByFiftyMoves() || this.isStalemate() || this.isInsufficientMaterial() || this.isThreefoldRepetition();
  }
  isGameOver() {
    return this.isCheckmate() || this.isDraw();
  }
  moves({ verbose = false, square = undefined, piece = undefined } = {}) {
    const moves = this._moves({ square, piece });
    if (verbose) {
      return moves.map((move) => new Move(this, move));
    } else {
      return moves.map((move) => this._moveToSan(move, moves));
    }
  }
  _moves({ legal = true, piece = undefined, square = undefined } = {}) {
    const forSquare = square ? square.toLowerCase() : undefined;
    const forPiece = piece?.toLowerCase();
    const moves = [];
    const us = this._turn;
    const them = swapColor(us);
    let firstSquare = Ox88.a8;
    let lastSquare = Ox88.h1;
    let singleSquare = false;
    if (forSquare) {
      if (!(forSquare in Ox88)) {
        return [];
      } else {
        firstSquare = lastSquare = Ox88[forSquare];
        singleSquare = true;
      }
    }
    for (let from = firstSquare;from <= lastSquare; from++) {
      if (from & 136) {
        from += 7;
        continue;
      }
      if (!this._board[from] || this._board[from].color === them) {
        continue;
      }
      const { type } = this._board[from];
      let to;
      if (type === PAWN) {
        if (forPiece && forPiece !== type)
          continue;
        to = from + PAWN_OFFSETS[us][0];
        if (!this._board[to]) {
          addMove(moves, us, from, to, PAWN);
          to = from + PAWN_OFFSETS[us][1];
          if (SECOND_RANK[us] === rank(from) && !this._board[to]) {
            addMove(moves, us, from, to, PAWN, undefined, BITS.BIG_PAWN);
          }
        }
        for (let j = 2;j < 4; j++) {
          to = from + PAWN_OFFSETS[us][j];
          if (to & 136)
            continue;
          if (this._board[to]?.color === them) {
            addMove(moves, us, from, to, PAWN, this._board[to].type, BITS.CAPTURE);
          } else if (to === this._epSquare) {
            addMove(moves, us, from, to, PAWN, PAWN, BITS.EP_CAPTURE);
          }
        }
      } else {
        if (forPiece && forPiece !== type)
          continue;
        for (let j = 0, len = PIECE_OFFSETS[type].length;j < len; j++) {
          const offset = PIECE_OFFSETS[type][j];
          to = from;
          while (true) {
            to += offset;
            if (to & 136)
              break;
            if (!this._board[to]) {
              addMove(moves, us, from, to, type);
            } else {
              if (this._board[to].color === us)
                break;
              addMove(moves, us, from, to, type, this._board[to].type, BITS.CAPTURE);
              break;
            }
            if (type === KNIGHT || type === KING)
              break;
          }
        }
      }
    }
    if (forPiece === undefined || forPiece === KING) {
      if (!singleSquare || lastSquare === this._kings[us]) {
        if (this._castling[us] & BITS.KSIDE_CASTLE) {
          const castlingFrom = this._kings[us];
          const castlingTo = castlingFrom + 2;
          if (!this._board[castlingFrom + 1] && !this._board[castlingTo] && !this._attacked(them, this._kings[us]) && !this._attacked(them, castlingFrom + 1) && !this._attacked(them, castlingTo)) {
            addMove(moves, us, this._kings[us], castlingTo, KING, undefined, BITS.KSIDE_CASTLE);
          }
        }
        if (this._castling[us] & BITS.QSIDE_CASTLE) {
          const castlingFrom = this._kings[us];
          const castlingTo = castlingFrom - 2;
          if (!this._board[castlingFrom - 1] && !this._board[castlingFrom - 2] && !this._board[castlingFrom - 3] && !this._attacked(them, this._kings[us]) && !this._attacked(them, castlingFrom - 1) && !this._attacked(them, castlingTo)) {
            addMove(moves, us, this._kings[us], castlingTo, KING, undefined, BITS.QSIDE_CASTLE);
          }
        }
      }
    }
    if (!legal || this._kings[us] === -1) {
      return moves;
    }
    const legalMoves = [];
    for (let i = 0, len = moves.length;i < len; i++) {
      this._makeMove(moves[i]);
      if (!this._isKingAttacked(us)) {
        legalMoves.push(moves[i]);
      }
      this._undoMove();
    }
    return legalMoves;
  }
  move(move, { strict = false } = {}) {
    let moveObj = null;
    if (typeof move === "string") {
      moveObj = this._moveFromSan(move, strict);
    } else if (move === null) {
      moveObj = this._moveFromSan(SAN_NULLMOVE, strict);
    } else if (typeof move === "object") {
      const moves = this._moves();
      for (let i = 0, len = moves.length;i < len; i++) {
        if (move.from === algebraic(moves[i].from) && move.to === algebraic(moves[i].to) && (!("promotion" in moves[i]) || move.promotion === moves[i].promotion)) {
          moveObj = moves[i];
          break;
        }
      }
    }
    if (!moveObj) {
      if (typeof move === "string") {
        throw new Error(`Invalid move: ${move}`);
      } else {
        throw new Error(`Invalid move: ${JSON.stringify(move)}`);
      }
    }
    if (this.isCheck() && moveObj.flags & BITS.NULL_MOVE) {
      throw new Error("Null move not allowed when in check");
    }
    const prettyMove = new Move(this, moveObj);
    this._makeMove(moveObj);
    this._incPositionCount();
    return prettyMove;
  }
  _push(move) {
    this._history.push({
      move,
      kings: { b: this._kings.b, w: this._kings.w },
      turn: this._turn,
      castling: { b: this._castling.b, w: this._castling.w },
      epSquare: this._epSquare,
      halfMoves: this._halfMoves,
      moveNumber: this._moveNumber
    });
  }
  _movePiece(from, to) {
    this._hash ^= this._pieceKey(from);
    this._board[to] = this._board[from];
    delete this._board[from];
    this._hash ^= this._pieceKey(to);
  }
  _makeMove(move) {
    const us = this._turn;
    const them = swapColor(us);
    this._push(move);
    if (move.flags & BITS.NULL_MOVE) {
      if (us === BLACK) {
        this._moveNumber++;
      }
      this._halfMoves++;
      this._turn = them;
      this._epSquare = EMPTY;
      return;
    }
    this._hash ^= this._epKey();
    this._hash ^= this._castlingKey();
    if (move.captured) {
      this._hash ^= this._pieceKey(move.to);
    }
    this._movePiece(move.from, move.to);
    if (move.flags & BITS.EP_CAPTURE) {
      if (this._turn === BLACK) {
        this._clear(move.to - 16);
      } else {
        this._clear(move.to + 16);
      }
    }
    if (move.promotion) {
      this._clear(move.to);
      this._set(move.to, { type: move.promotion, color: us });
    }
    if (this._board[move.to].type === KING) {
      this._kings[us] = move.to;
      if (move.flags & BITS.KSIDE_CASTLE) {
        const castlingTo = move.to - 1;
        const castlingFrom = move.to + 1;
        this._movePiece(castlingFrom, castlingTo);
      } else if (move.flags & BITS.QSIDE_CASTLE) {
        const castlingTo = move.to + 1;
        const castlingFrom = move.to - 2;
        this._movePiece(castlingFrom, castlingTo);
      }
      this._castling[us] = 0;
    }
    if (this._castling[us]) {
      for (let i = 0, len = ROOKS[us].length;i < len; i++) {
        if (move.from === ROOKS[us][i].square && this._castling[us] & ROOKS[us][i].flag) {
          this._castling[us] ^= ROOKS[us][i].flag;
          break;
        }
      }
    }
    if (this._castling[them]) {
      for (let i = 0, len = ROOKS[them].length;i < len; i++) {
        if (move.to === ROOKS[them][i].square && this._castling[them] & ROOKS[them][i].flag) {
          this._castling[them] ^= ROOKS[them][i].flag;
          break;
        }
      }
    }
    this._hash ^= this._castlingKey();
    if (move.flags & BITS.BIG_PAWN) {
      let epSquare;
      if (us === BLACK) {
        epSquare = move.to - 16;
      } else {
        epSquare = move.to + 16;
      }
      if (!(move.to - 1 & 136) && this._board[move.to - 1]?.type === PAWN && this._board[move.to - 1]?.color === them || !(move.to + 1 & 136) && this._board[move.to + 1]?.type === PAWN && this._board[move.to + 1]?.color === them) {
        this._epSquare = epSquare;
        this._hash ^= this._epKey();
      } else {
        this._epSquare = EMPTY;
      }
    } else {
      this._epSquare = EMPTY;
    }
    if (move.piece === PAWN) {
      this._halfMoves = 0;
    } else if (move.flags & (BITS.CAPTURE | BITS.EP_CAPTURE)) {
      this._halfMoves = 0;
    } else {
      this._halfMoves++;
    }
    if (us === BLACK) {
      this._moveNumber++;
    }
    this._turn = them;
    this._hash ^= SIDE_KEY;
  }
  undo() {
    const hash = this._hash;
    const move = this._undoMove();
    if (move) {
      const prettyMove = new Move(this, move);
      this._decPositionCount(hash);
      return prettyMove;
    }
    return null;
  }
  _undoMove() {
    const old = this._history.pop();
    if (old === undefined) {
      return null;
    }
    this._hash ^= this._epKey();
    this._hash ^= this._castlingKey();
    const move = old.move;
    this._kings = old.kings;
    this._turn = old.turn;
    this._castling = old.castling;
    this._epSquare = old.epSquare;
    this._halfMoves = old.halfMoves;
    this._moveNumber = old.moveNumber;
    this._hash ^= this._epKey();
    this._hash ^= this._castlingKey();
    this._hash ^= SIDE_KEY;
    const us = this._turn;
    const them = swapColor(us);
    if (move.flags & BITS.NULL_MOVE) {
      return move;
    }
    this._movePiece(move.to, move.from);
    if (move.piece) {
      this._clear(move.from);
      this._set(move.from, { type: move.piece, color: us });
    }
    if (move.captured) {
      if (move.flags & BITS.EP_CAPTURE) {
        let index;
        if (us === BLACK) {
          index = move.to - 16;
        } else {
          index = move.to + 16;
        }
        this._set(index, { type: PAWN, color: them });
      } else {
        this._set(move.to, { type: move.captured, color: them });
      }
    }
    if (move.flags & (BITS.KSIDE_CASTLE | BITS.QSIDE_CASTLE)) {
      let castlingTo, castlingFrom;
      if (move.flags & BITS.KSIDE_CASTLE) {
        castlingTo = move.to + 1;
        castlingFrom = move.to - 1;
      } else {
        castlingTo = move.to - 2;
        castlingFrom = move.to + 1;
      }
      this._movePiece(castlingFrom, castlingTo);
    }
    return move;
  }
  pgn({ newline = `
`, maxWidth = 0 } = {}) {
    const result = [];
    let headerExists = false;
    for (const i in this._header) {
      const headerTag = this._header[i];
      if (headerTag)
        result.push(`[${i} "${this._header[i]}"]` + newline);
      headerExists = true;
    }
    if (headerExists && this._history.length) {
      result.push(newline);
    }
    const appendComment = (moveString) => {
      const comment = this._comments[this.fen()];
      if (typeof comment !== "undefined") {
        const delimiter = moveString.length > 0 ? " " : "";
        moveString = `${moveString}${delimiter}{${comment}}`;
      }
      return moveString;
    };
    const reversedHistory = [];
    while (this._history.length > 0) {
      reversedHistory.push(this._undoMove());
    }
    const moves = [];
    let moveString = "";
    if (reversedHistory.length === 0) {
      moves.push(appendComment(""));
    }
    while (reversedHistory.length > 0) {
      moveString = appendComment(moveString);
      const move = reversedHistory.pop();
      if (!move) {
        break;
      }
      if (!this._history.length && move.color === "b") {
        const prefix = `${this._moveNumber}. ...`;
        moveString = moveString ? `${moveString} ${prefix}` : prefix;
      } else if (move.color === "w") {
        if (moveString.length) {
          moves.push(moveString);
        }
        moveString = this._moveNumber + ".";
      }
      moveString = moveString + " " + this._moveToSan(move, this._moves({ legal: true }));
      this._makeMove(move);
    }
    if (moveString.length) {
      moves.push(appendComment(moveString));
    }
    moves.push(this._header.Result || "*");
    if (maxWidth === 0) {
      return result.join("") + moves.join(" ");
    }
    const strip = function() {
      if (result.length > 0 && result[result.length - 1] === " ") {
        result.pop();
        return true;
      }
      return false;
    };
    const wrapComment = function(width, move) {
      for (const token of move.split(" ")) {
        if (!token) {
          continue;
        }
        if (width + token.length > maxWidth) {
          while (strip()) {
            width--;
          }
          result.push(newline);
          width = 0;
        }
        result.push(token);
        width += token.length;
        result.push(" ");
        width++;
      }
      if (strip()) {
        width--;
      }
      return width;
    };
    let currentWidth = 0;
    for (let i = 0;i < moves.length; i++) {
      if (currentWidth + moves[i].length > maxWidth) {
        if (moves[i].includes("{")) {
          currentWidth = wrapComment(currentWidth, moves[i]);
          continue;
        }
      }
      if (currentWidth + moves[i].length > maxWidth && i !== 0) {
        if (result[result.length - 1] === " ") {
          result.pop();
        }
        result.push(newline);
        currentWidth = 0;
      } else if (i !== 0) {
        result.push(" ");
        currentWidth++;
      }
      result.push(moves[i]);
      currentWidth += moves[i].length;
    }
    return result.join("");
  }
  header(...args) {
    for (let i = 0;i < args.length; i += 2) {
      if (typeof args[i] === "string" && typeof args[i + 1] === "string") {
        this._header[args[i]] = args[i + 1];
      }
    }
    return this._header;
  }
  setHeader(key, value) {
    this._header[key] = value ?? SEVEN_TAG_ROSTER[key] ?? null;
    return this.getHeaders();
  }
  removeHeader(key) {
    if (key in this._header) {
      this._header[key] = SEVEN_TAG_ROSTER[key] || null;
      return true;
    }
    return false;
  }
  getHeaders() {
    const nonNullHeaders = {};
    for (const [key, value] of Object.entries(this._header)) {
      if (value !== null) {
        nonNullHeaders[key] = value;
      }
    }
    return nonNullHeaders;
  }
  loadPgn(pgn, { strict = false, newlineChar = `\r?
` } = {}) {
    if (newlineChar !== `\r?
`) {
      pgn = pgn.replace(new RegExp(newlineChar, "g"), `
`);
    }
    const parsedPgn = peg$parse(pgn);
    this.reset();
    const headers = parsedPgn.headers;
    let fen = "";
    for (const key in headers) {
      if (key.toLowerCase() === "fen") {
        fen = headers[key];
      }
      this.header(key, headers[key]);
    }
    if (!strict) {
      if (fen) {
        this.load(fen, { preserveHeaders: true });
      }
    } else {
      if (headers["SetUp"] === "1") {
        if (!("FEN" in headers)) {
          throw new Error("Invalid PGN: FEN tag must be supplied with SetUp tag");
        }
        this.load(headers["FEN"], { preserveHeaders: true });
      }
    }
    let node = parsedPgn.root;
    while (node) {
      if (node.move) {
        const move = this._moveFromSan(node.move, strict);
        if (move == null) {
          throw new Error(`Invalid move in PGN: ${node.move}`);
        } else {
          this._makeMove(move);
          this._incPositionCount();
        }
      }
      if (node.comment !== undefined) {
        this._comments[this.fen()] = node.comment;
      }
      node = node.variations[0];
    }
    const result = parsedPgn.result;
    if (result && Object.keys(this._header).length && this._header["Result"] !== result) {
      this.setHeader("Result", result);
    }
  }
  _moveToSan(move, moves) {
    let output = "";
    if (move.flags & BITS.KSIDE_CASTLE) {
      output = "O-O";
    } else if (move.flags & BITS.QSIDE_CASTLE) {
      output = "O-O-O";
    } else if (move.flags & BITS.NULL_MOVE) {
      return SAN_NULLMOVE;
    } else {
      if (move.piece !== PAWN) {
        const disambiguator = getDisambiguator(move, moves);
        output += move.piece.toUpperCase() + disambiguator;
      }
      if (move.flags & (BITS.CAPTURE | BITS.EP_CAPTURE)) {
        if (move.piece === PAWN) {
          output += algebraic(move.from)[0];
        }
        output += "x";
      }
      output += algebraic(move.to);
      if (move.promotion) {
        output += "=" + move.promotion.toUpperCase();
      }
    }
    this._makeMove(move);
    if (this.isCheck()) {
      if (this.isCheckmate()) {
        output += "#";
      } else {
        output += "+";
      }
    }
    this._undoMove();
    return output;
  }
  _moveFromSan(move, strict = false) {
    let cleanMove = strippedSan(move);
    if (!strict) {
      if (cleanMove === "0-0") {
        cleanMove = "O-O";
      } else if (cleanMove === "0-0-0") {
        cleanMove = "O-O-O";
      }
    }
    if (cleanMove == SAN_NULLMOVE) {
      const res = {
        color: this._turn,
        from: 0,
        to: 0,
        piece: "k",
        flags: BITS.NULL_MOVE
      };
      return res;
    }
    let pieceType = inferPieceType(cleanMove);
    let moves = this._moves({ legal: true, piece: pieceType });
    for (let i = 0, len = moves.length;i < len; i++) {
      if (cleanMove === strippedSan(this._moveToSan(moves[i], moves))) {
        return moves[i];
      }
    }
    if (strict) {
      return null;
    }
    let piece = undefined;
    let matches = undefined;
    let from = undefined;
    let to = undefined;
    let promotion = undefined;
    let overlyDisambiguated = false;
    matches = cleanMove.match(/([pnbrqkPNBRQK])?([a-h][1-8])x?-?([a-h][1-8])([qrbnQRBN])?/);
    if (matches) {
      piece = matches[1];
      from = matches[2];
      to = matches[3];
      promotion = matches[4];
      if (from.length == 1) {
        overlyDisambiguated = true;
      }
    } else {
      matches = cleanMove.match(/([pnbrqkPNBRQK])?([a-h]?[1-8]?)x?-?([a-h][1-8])([qrbnQRBN])?/);
      if (matches) {
        piece = matches[1];
        from = matches[2];
        to = matches[3];
        promotion = matches[4];
        if (from.length == 1) {
          overlyDisambiguated = true;
        }
      }
    }
    pieceType = inferPieceType(cleanMove);
    moves = this._moves({
      legal: true,
      piece: piece ? piece : pieceType
    });
    if (!to) {
      return null;
    }
    for (let i = 0, len = moves.length;i < len; i++) {
      if (!from) {
        if (cleanMove === strippedSan(this._moveToSan(moves[i], moves)).replace("x", "")) {
          return moves[i];
        }
      } else if ((!piece || piece.toLowerCase() == moves[i].piece) && Ox88[from] == moves[i].from && Ox88[to] == moves[i].to && (!promotion || promotion.toLowerCase() == moves[i].promotion)) {
        return moves[i];
      } else if (overlyDisambiguated) {
        const square = algebraic(moves[i].from);
        if ((!piece || piece.toLowerCase() == moves[i].piece) && Ox88[to] == moves[i].to && (from == square[0] || from == square[1]) && (!promotion || promotion.toLowerCase() == moves[i].promotion)) {
          return moves[i];
        }
      }
    }
    return null;
  }
  ascii() {
    let s = `   +------------------------+
`;
    for (let i = Ox88.a8;i <= Ox88.h1; i++) {
      if (file(i) === 0) {
        s += " " + "87654321"[rank(i)] + " |";
      }
      if (this._board[i]) {
        const piece = this._board[i].type;
        const color = this._board[i].color;
        const symbol = color === WHITE ? piece.toUpperCase() : piece.toLowerCase();
        s += " " + symbol + " ";
      } else {
        s += " . ";
      }
      if (i + 1 & 136) {
        s += `|
`;
        i += 8;
      }
    }
    s += `   +------------------------+
`;
    s += "     a  b  c  d  e  f  g  h";
    return s;
  }
  perft(depth) {
    const moves = this._moves({ legal: false });
    let nodes = 0;
    const color = this._turn;
    for (let i = 0, len = moves.length;i < len; i++) {
      this._makeMove(moves[i]);
      if (!this._isKingAttacked(color)) {
        if (depth - 1 > 0) {
          nodes += this.perft(depth - 1);
        } else {
          nodes++;
        }
      }
      this._undoMove();
    }
    return nodes;
  }
  setTurn(color) {
    if (this._turn == color) {
      return false;
    }
    this.move("--");
    return true;
  }
  turn() {
    return this._turn;
  }
  board() {
    const output = [];
    let row = [];
    for (let i = Ox88.a8;i <= Ox88.h1; i++) {
      if (this._board[i] == null) {
        row.push(null);
      } else {
        row.push({
          square: algebraic(i),
          type: this._board[i].type,
          color: this._board[i].color
        });
      }
      if (i + 1 & 136) {
        output.push(row);
        row = [];
        i += 8;
      }
    }
    return output;
  }
  squareColor(square) {
    if (square in Ox88) {
      const sq = Ox88[square];
      return (rank(sq) + file(sq)) % 2 === 0 ? "light" : "dark";
    }
    return null;
  }
  history({ verbose = false } = {}) {
    const reversedHistory = [];
    const moveHistory = [];
    while (this._history.length > 0) {
      reversedHistory.push(this._undoMove());
    }
    while (true) {
      const move = reversedHistory.pop();
      if (!move) {
        break;
      }
      if (verbose) {
        moveHistory.push(new Move(this, move));
      } else {
        moveHistory.push(this._moveToSan(move, this._moves()));
      }
      this._makeMove(move);
    }
    return moveHistory;
  }
  _getPositionCount(hash) {
    return this._positionCount.get(hash) ?? 0;
  }
  _incPositionCount() {
    this._positionCount.set(this._hash, (this._positionCount.get(this._hash) ?? 0) + 1);
  }
  _decPositionCount(hash) {
    const currentCount = this._positionCount.get(hash) ?? 0;
    if (currentCount === 1) {
      this._positionCount.delete(hash);
    } else {
      this._positionCount.set(hash, currentCount - 1);
    }
  }
  _pruneComments() {
    const reversedHistory = [];
    const currentComments = {};
    const copyComment = (fen) => {
      if (fen in this._comments) {
        currentComments[fen] = this._comments[fen];
      }
    };
    while (this._history.length > 0) {
      reversedHistory.push(this._undoMove());
    }
    copyComment(this.fen());
    while (true) {
      const move = reversedHistory.pop();
      if (!move) {
        break;
      }
      this._makeMove(move);
      copyComment(this.fen());
    }
    this._comments = currentComments;
  }
  getComment() {
    return this._comments[this.fen()];
  }
  setComment(comment) {
    this._comments[this.fen()] = comment.replace("{", "[").replace("}", "]");
  }
  deleteComment() {
    return this.removeComment();
  }
  removeComment() {
    const comment = this._comments[this.fen()];
    delete this._comments[this.fen()];
    return comment;
  }
  getComments() {
    this._pruneComments();
    return Object.keys(this._comments).map((fen) => {
      return { fen, comment: this._comments[fen] };
    });
  }
  deleteComments() {
    return this.removeComments();
  }
  removeComments() {
    this._pruneComments();
    return Object.keys(this._comments).map((fen) => {
      const comment = this._comments[fen];
      delete this._comments[fen];
      return { fen, comment };
    });
  }
  setCastlingRights(color, rights) {
    for (const side of [KING, QUEEN]) {
      if (rights[side] !== undefined) {
        if (rights[side]) {
          this._castling[color] |= SIDES[side];
        } else {
          this._castling[color] &= ~SIDES[side];
        }
      }
    }
    this._updateCastlingRights();
    const result = this.getCastlingRights(color);
    return (rights[KING] === undefined || rights[KING] === result[KING]) && (rights[QUEEN] === undefined || rights[QUEEN] === result[QUEEN]);
  }
  getCastlingRights(color) {
    return {
      [KING]: (this._castling[color] & SIDES[KING]) !== 0,
      [QUEEN]: (this._castling[color] & SIDES[QUEEN]) !== 0
    };
  }
  moveNumber() {
    return this._moveNumber;
  }
}

// src/chess/moveUtils.ts
var UCI_PATTERN = /^[a-h][1-8][a-h][1-8][qrbn]?$/i;
function isUci(value) {
  return UCI_PATTERN.test(value);
}
function uciToDescriptor(value) {
  if (!isUci(value)) {
    throw new Error(`Not a UCI move: ${value}`);
  }
  const promotion = value.length === 5 ? value[4].toLowerCase() : undefined;
  return {
    from: value.slice(0, 2).toLowerCase(),
    to: value.slice(2, 4).toLowerCase(),
    ...promotion ? { promotion } : {}
  };
}
function toUci(move) {
  return `${move.from}${move.to}${move.promotion ?? ""}`;
}
function moveToRecord(move, index) {
  const isKingsideCastle = move.isKingsideCastle() || move.flags.includes("k");
  const isQueensideCastle = move.isQueensideCastle() || move.flags.includes("q");
  const isCastle = isKingsideCastle || isQueensideCastle;
  const isEnPassant = move.isEnPassant();
  const captured = move.captured ?? (isEnPassant ? "p" : undefined);
  return {
    san: move.san,
    uci: toUci({ from: move.from, to: move.to, promotion: move.promotion }),
    from: move.from,
    to: move.to,
    ...move.promotion ? { promotion: move.promotion } : {},
    piece: move.piece,
    color: move.color,
    ...captured ? { captured } : {},
    isCapture: move.isCapture() || isEnPassant,
    isCastle,
    isKingsideCastle,
    isQueensideCastle,
    isEnPassant,
    isPromotion: move.isPromotion(),
    fen: move.after,
    index
  };
}

// src/chess/game.ts
var STANDARD_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
function errorMessage(error) {
  return error instanceof Error ? error.message : String(error);
}
function validatePosition(fen) {
  new Chess(fen);
}

class ChessGame {
  chess;
  moves = [];
  cursor = 0;
  startFen = STANDARD_FEN;
  headers = {};
  constructor(fen = STANDARD_FEN) {
    validatePosition(fen);
    this.startFen = fen;
    this.chess = new Chess(fen);
  }
  newGame(fen = STANDARD_FEN) {
    validatePosition(fen);
    this.startFen = fen;
    this.headers = {};
    this.moves = [];
    this.cursor = 0;
    this.chess = new Chess(fen);
    return this.snapshot();
  }
  loadFen(fen) {
    return this.newGame(fen);
  }
  getFen() {
    return this.chess.fen();
  }
  getTurn() {
    return this.chess.turn();
  }
  getBoard() {
    return this.chess.board().map((row) => row.map((piece) => piece ? {
      square: piece.square,
      type: piece.type,
      color: piece.color
    } : null));
  }
  getLegalMoves(square) {
    const verbose = square ? this.chess.moves({ verbose: true, square }) : this.chess.moves({ verbose: true });
    return verbose.map((move) => toUci({ from: move.from, to: move.to, promotion: move.promotion }));
  }
  getHistory() {
    return [...this.moves];
  }
  getHeaders() {
    return { ...this.headers };
  }
  setHeader(key, value) {
    this.headers[key] = value;
  }
  playMove(input) {
    try {
      const descriptor = typeof input === "string" && isUci(input) ? uciToDescriptor(input) : input;
      const played = this.chess.move(descriptor);
      this.moves.length = this.cursor;
      const record = moveToRecord(played, this.cursor);
      this.moves.push(record);
      this.cursor++;
      return { ok: true, move: record, snapshot: this.snapshot() };
    } catch (error) {
      return { ok: false, error: errorMessage(error), snapshot: this.snapshot() };
    }
  }
  undo() {
    if (this.cursor === 0)
      return { ok: false, snapshot: this.snapshot() };
    this.replayTo(this.cursor - 1);
    return { ok: true, snapshot: this.snapshot() };
  }
  redo() {
    if (this.cursor >= this.moves.length) {
      return { ok: false, snapshot: this.snapshot() };
    }
    this.replayTo(this.cursor + 1);
    return { ok: true, snapshot: this.snapshot() };
  }
  goToPly(ply) {
    if (!Number.isInteger(ply) || ply < 0 || ply > this.moves.length) {
      return { ok: false, snapshot: this.snapshot() };
    }
    this.replayTo(ply);
    return { ok: true, snapshot: this.snapshot() };
  }
  getEnginePosition() {
    const uciMoves = this.moves.slice(0, this.cursor).map((move) => move.uci);
    const tail = uciMoves.length > 0 ? ` moves ${uciMoves.join(" ")}` : "";
    return {
      fen: this.chess.fen(),
      uciMoves,
      uciPositionCommand: `position fen ${this.startFen}${tail}`
    };
  }
  exportPgn() {
    return this.buildPgn(this.cursor);
  }
  exportFullPgn() {
    return this.buildPgn(this.moves.length);
  }
  buildPgn(plyCount) {
    const temp = new Chess(this.startFen);
    for (const move of this.moves.slice(0, plyCount)) {
      temp.move({ from: move.from, to: move.to, promotion: move.promotion });
    }
    for (const [key, value] of Object.entries(this.headers)) {
      if (value)
        temp.setHeader(key, value);
    }
    if (this.startFen !== STANDARD_FEN) {
      temp.setHeader("SetUp", "1");
      temp.setHeader("FEN", this.startFen);
    }
    return temp.pgn();
  }
  importPgn(pgn) {
    const temp = new Chess;
    temp.loadPgn(pgn);
    const headers = temp.getHeaders();
    const candidate = headers.SetUp === "1" && headers.FEN ? headers.FEN : STANDARD_FEN;
    validatePosition(candidate);
    const rawMoves = temp.history({ verbose: true });
    this.startFen = candidate;
    this.headers = { ...headers };
    this.moves = [];
    this.cursor = 0;
    this.chess = new Chess(candidate);
    for (const move of rawMoves) {
      const played = this.chess.move({
        from: move.from,
        to: move.to,
        promotion: move.promotion
      });
      this.moves.push(moveToRecord(played, this.moves.length));
      this.cursor++;
    }
    return this.snapshot();
  }
  snapshot() {
    const inCheck = this.chess.isCheck();
    const isCheckmate = this.chess.isCheckmate();
    const isStalemate = this.chess.isStalemate();
    const isDraw = this.chess.isDraw();
    let status = "playing";
    if (isCheckmate)
      status = "checkmate";
    else if (isStalemate)
      status = "stalemate";
    else if (isDraw)
      status = "draw";
    else if (inCheck)
      status = "check";
    return {
      fen: this.chess.fen(),
      startFen: this.startFen,
      board: this.getBoard(),
      turn: this.getTurn(),
      status,
      inCheck,
      isCheckmate,
      isStalemate,
      isDraw,
      isGameOver: this.chess.isGameOver(),
      legalMoves: this.getLegalMoves(),
      moves: [...this.moves],
      cursor: this.cursor,
      currentMoveIndex: this.cursor === 0 ? -1 : this.cursor - 1,
      canUndo: this.cursor > 0,
      canRedo: this.cursor < this.moves.length,
      pgn: this.exportPgn()
    };
  }
  replayTo(ply) {
    this.chess = new Chess(this.startFen);
    for (let i = 0;i < ply; i++) {
      const move = this.moves[i];
      this.chess.move({
        from: move.from,
        to: move.to,
        promotion: move.promotion
      });
    }
    this.cursor = ply;
  }
}
// src/shared/clock.ts
var CLOCK_PRESETS_SECONDS = [60, 180, 300, 600, 900];
var CLOCK_LIMITS = {
  minInitialSeconds: 10,
  maxInitialSeconds: 3 * 60 * 60,
  maxIncrementSeconds: 60
};
var DEFAULT_CONFIG = {
  initialSeconds: 300,
  incrementSeconds: 0
};
function clampInteger(value, min, max, fallback) {
  const number = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(number))
    return fallback;
  return Math.max(min, Math.min(max, Math.round(number)));
}
function side(value) {
  return value === "w" || value === "b" ? value : null;
}
function otherSide(color) {
  return color === "w" ? "b" : "w";
}
function normalizeClockConfig(value) {
  const source = value ?? {};
  return {
    initialSeconds: clampInteger(source.initialSeconds, CLOCK_LIMITS.minInitialSeconds, CLOCK_LIMITS.maxInitialSeconds, DEFAULT_CONFIG.initialSeconds),
    incrementSeconds: clampInteger(source.incrementSeconds, 0, CLOCK_LIMITS.maxIncrementSeconds, DEFAULT_CONFIG.incrementSeconds)
  };
}
function defaultSavedClock(config = DEFAULT_CONFIG) {
  const safe = normalizeClockConfig(config);
  const initialMs = safe.initialSeconds * 1000;
  return {
    ...safe,
    whiteRemainingMs: initialMs,
    blackRemainingMs: initialMs,
    active: "w",
    winner: null
  };
}
function normalizeSavedClock(value) {
  if (!value || typeof value !== "object")
    return null;
  const source = value;
  const config = normalizeClockConfig(source);
  return {
    ...config,
    whiteRemainingMs: clampInteger(source.whiteRemainingMs, 0, CLOCK_LIMITS.maxInitialSeconds * 1000, config.initialSeconds * 1000),
    blackRemainingMs: clampInteger(source.blackRemainingMs, 0, CLOCK_LIMITS.maxInitialSeconds * 1000, config.initialSeconds * 1000),
    active: side(source.active),
    winner: side(source.winner)
  };
}
function createClock(config = DEFAULT_CONFIG, now = Date.now()) {
  const saved = defaultSavedClock(config);
  return {
    ...saved,
    running: true,
    deadlineAt: now + saved.whiteRemainingMs
  };
}
function createClockForSide(config = DEFAULT_CONFIG, activeSide = "w", now = Date.now()) {
  const saved = {
    ...defaultSavedClock(config),
    active: activeSide
  };
  const left = activeSide === "w" ? saved.whiteRemainingMs : saved.blackRemainingMs;
  return {
    ...saved,
    running: true,
    deadlineAt: now + left
  };
}
function clockFromSaved(saved) {
  return {
    ...normalizeSavedClock(saved) ?? defaultSavedClock(),
    running: false,
    deadlineAt: null
  };
}
function resumeSavedClockForPlay(saved, sideToMove, fallback = DEFAULT_CONFIG, now = Date.now()) {
  const normalized = normalizeSavedClock(saved);
  if (!normalized)
    return createClockForSide(fallback, sideToMove, now);
  if (normalized.winner)
    return clockFromSaved(normalized);
  const aligned = {
    ...clockFromSaved(normalized),
    active: sideToMove,
    winner: null
  };
  return resumeClock(aligned, now);
}
function remainingFor(state, color) {
  return color === "w" ? state.whiteRemainingMs : state.blackRemainingMs;
}
function withRemaining(state, color, ms) {
  const safe = Math.max(0, Math.round(ms));
  return color === "w" ? { ...state, whiteRemainingMs: safe } : { ...state, blackRemainingMs: safe };
}
function remainingMs(state, now = Date.now()) {
  if (!state.running || !state.active || state.deadlineAt === null) {
    return state.active ? remainingFor(state, state.active) : 0;
  }
  return Math.max(0, state.deadlineAt - now);
}
function clockView(state, now = Date.now()) {
  const activeMs = remainingMs(state, now);
  return {
    whiteMs: state.active === "w" ? activeMs : state.whiteRemainingMs,
    blackMs: state.active === "b" ? activeMs : state.blackRemainingMs,
    active: state.active,
    running: state.running,
    winner: state.winner
  };
}
function freeze(state, now) {
  if (!state.running || !state.active || state.deadlineAt === null)
    return state;
  return {
    ...withRemaining(state, state.active, remainingMs(state, now)),
    running: false,
    deadlineAt: null
  };
}
function pauseClock(state, now = Date.now()) {
  return freeze(state, now);
}
function flagClock(state, now = Date.now()) {
  const stopped = freeze(state, now);
  if (!stopped.active)
    return stopped;
  return {
    ...withRemaining(stopped, stopped.active, 0),
    active: null,
    running: false,
    deadlineAt: null,
    winner: otherSide(stopped.active)
  };
}
function resumeClock(state, now = Date.now()) {
  if (state.running || state.winner || !state.active)
    return state;
  const left = remainingFor(state, state.active);
  if (left <= 0)
    return flagClock(state, now);
  return { ...state, running: true, deadlineAt: now + left };
}
function applyMoveClock(state, mover, now = Date.now()) {
  if (state.winner || state.active !== mover)
    return state;
  const wasRunning = state.running;
  const stopped = freeze(state, now);
  const moverMs = remainingFor(stopped, mover);
  if (moverMs <= 0)
    return flagClock(stopped, now);
  const incremented = withRemaining(stopped, mover, moverMs + state.incrementSeconds * 1000);
  const next = otherSide(mover);
  const nextMs = remainingFor(incremented, next);
  if (nextMs <= 0)
    return flagClock(incremented, now);
  return {
    ...incremented,
    active: next,
    running: wasRunning,
    deadlineAt: wasRunning ? now + nextMs : null
  };
}
function clockToSaved(state, now = Date.now()) {
  const stopped = freeze(state, now);
  return {
    initialSeconds: stopped.initialSeconds,
    incrementSeconds: stopped.incrementSeconds,
    whiteRemainingMs: stopped.whiteRemainingMs,
    blackRemainingMs: stopped.blackRemainingMs,
    active: stopped.active,
    winner: stopped.winner
  };
}
function formatClock(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

// src/shared/analysisArrows.ts
function uciOf(move) {
  return `${move.from}${move.to}${move.promotion ?? ""}`;
}
function analysisArrowMoves(lines, fen, analysedFen) {
  if (!analysedFen || analysedFen !== fen)
    return [];
  let chess;
  try {
    chess = new Chess(fen);
  } catch {
    return [];
  }
  const legal = new Set(chess.moves({ verbose: true }).map((move) => uciOf(move)));
  const result = [];
  for (const line of lines.slice(0, 3)) {
    const uci = line.pv[0];
    if (!uci || typeof uci !== "string")
      continue;
    if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci))
      continue;
    if (!legal.has(uci))
      continue;
    if (!result.includes(uci))
      result.push(uci);
    if (result.length === 3)
      break;
  }
  return result;
}

// src/client/api.ts
var fetchClient = {
  request(path, init) {
    return fetch(path, init);
  }
};
var client = fetchClient;
function jsonPost(body) {
  return {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  };
}
var gamePath = (id) => `/api/games/${encodeURIComponent(id)}`;
var api = {
  request(path, init) {
    return client.request(path, init);
  },
  status() {
    return client.request("/api/status");
  },
  analyze(body, signal) {
    return client.request("/api/analyze", { ...jsonPost(body), signal });
  },
  wakeLockStatus() {
    return client.request("/api/wake-lock/status");
  },
  setWakeLock(active) {
    return client.request(`/api/wake-lock/${active ? "acquire" : "release"}`, {
      method: "POST"
    });
  },
  gameAnalysisStatus() {
    return client.request("/api/game-analysis/status");
  },
  startGameAnalysis(body) {
    return client.request("/api/game-analysis/start", jsonPost(body));
  },
  stopGameAnalysis() {
    return client.request("/api/game-analysis/stop", { method: "POST" });
  },
  cachedGameAnalysis(gameId, mode) {
    return client.request(`${gamePath(gameId)}/analysis?mode=${encodeURIComponent(mode)}`);
  },
  listGames() {
    return client.request("/api/games");
  },
  getGame(id) {
    return client.request(gamePath(id));
  },
  renameGame(id, name) {
    return client.request(gamePath(id), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name })
    });
  },
  deleteGame(id) {
    return client.request(gamePath(id), { method: "DELETE" });
  },
  exportPgn(id) {
    return client.request(`${gamePath(id)}/pgn`);
  },
  importPgn(pgn) {
    return client.request("/api/pgn/import", jsonPost({ pgn }));
  },
  playStart(body) {
    return client.request("/api/play/start", jsonPost(body));
  },
  playStatus() {
    return client.request("/api/play/status");
  },
  playStop() {
    return client.request("/api/play/stop", { method: "POST" });
  },
  playExit() {
    return client.request("/api/play/exit", { method: "POST" });
  }
};

// src/shared/gameSession.ts
var EMPTY_SESSION = {
  activeGameId: null,
  playGameId: null,
  playEnabled: false
};
function saveTargetId(session) {
  return session.playEnabled ? session.playGameId : session.activeGameId;
}
function saveRequest(session) {
  const id = saveTargetId(session);
  return id ? { method: "PUT", url: `/api/games/${encodeURIComponent(id)}` } : { method: "POST", url: "/api/games" };
}
function enterReview(session, id) {
  return { activeGameId: id, playGameId: null, playEnabled: false };
}
function exitReview(session) {
  return { ...session, activeGameId: null };
}
function enterPlay(session) {
  return { activeGameId: null, playGameId: null, playEnabled: true };
}
function resumeGame(session, id) {
  return { activeGameId: null, playGameId: id, playEnabled: true };
}
function exitPlay(session) {
  return { ...EMPTY_SESSION };
}

// src/shared/gameName.ts
var GAME_NAME_MAX = 80;
var DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
var MONTHS = [
  "ژانویه",
  "فوریه",
  "مارس",
  "آوریل",
  "مه",
  "ژوئن",
  "ژوئیه",
  "اوت",
  "سپتامبر",
  "اکتبر",
  "نوامبر",
  "دسامبر"
];
function persianNumber(value) {
  return String(value).split("").map((char) => DIGITS[Number(char)] ?? char).join("");
}
function normalizeGameName(value) {
  if (typeof value !== "string")
    return null;
  for (const char of value) {
    const code = char.codePointAt(0) ?? 0;
    if (code < 32 || code === 127)
      return null;
  }
  const name = value.trim().replace(/\s+/g, " ");
  if (name.length === 0 || name.length > GAME_NAME_MAX)
    return null;
  return name;
}
function defaultGameName(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime()))
    return "بازی بدون نام";
  return `بازی ${persianNumber(date.getUTCDate())} ${MONTHS[date.getUTCMonth()]} ${persianNumber(date.getUTCFullYear())}`;
}
function displayGameName(name, createdAt) {
  return normalizeGameName(name) ?? defaultGameName(typeof createdAt === "string" ? createdAt : "");
}

// src/classification/config.ts
var CLASSIFICATION_CONFIG = {
  thresholds: {
    bestMax: 5,
    excellentMax: 20,
    goodMax: 50,
    inaccuracyMax: 100,
    mistakeMax: 200
  },
  mateBase: 1e5,
  winCp: 300,
  noWinCp: 50,
  missedWinAfterMinCp: -300,
  brilliant: {
    beforeMaxCp: 50,
    beforeMinCp: -300,
    afterMinCp: 150,
    minSwingCp: 200
  },
  accuracyScale: 200,
  accuracyLossCap: 1000,
  reportedLossCap: 2000,
  depthTolerance: 2,
  fenCacheLimit: 256
};

// src/classification/scoring.ts
function toWhiteScore(score, sideToMove) {
  const sign = sideToMove === "w" ? 1 : -1;
  return { kind: score.kind, value: score.value * sign };
}
function comparableWhite(score) {
  if (score.kind === "cp")
    return score.value;
  const magnitude = CLASSIFICATION_CONFIG.mateBase - Math.abs(score.value);
  return score.value > 0 ? magnitude : -magnitude;
}
function playerValue(score, color) {
  return comparableWhite(score) * (color === "w" ? 1 : -1);
}

// src/shared/focusColor.ts
var MISTAKE_QUALITIES = new Set([
  "inaccuracy",
  "mistake",
  "blunder",
  "missed-win"
]);
function toFocusWhite(score, sideToMove) {
  return toWhiteScore(score, sideToMove);
}
function focusValue(score, sideToMove, targetColor) {
  return playerValue(toFocusWhite(score, sideToMove), targetColor);
}
function focusScoreText(score, sideToMove, targetColor) {
  const value = focusValue(score, sideToMove, targetColor);
  if (score.kind === "mate") {
    const plies = Math.max(1, Math.abs(score.value));
    return value > 0 ? `مات در ${plies} پلای — به نفع هدف` : `مات در ${plies} پلای — علیه هدف`;
  }
  return `${value > 0 ? "+" : ""}${(value / 100).toFixed(2)}`;
}
function focusVerdict(score, sideToMove, targetColor) {
  if (score.kind === "mate") {
    return focusValue(score, sideToMove, targetColor) > 0 ? "mate-for" : "mate-against";
  }
  const value = focusValue(score, sideToMove, targetColor);
  const { winCp, noWinCp } = CLASSIFICATION_CONFIG;
  if (value >= winCp)
    return "winning";
  if (value >= noWinCp)
    return "advantage";
  if (value <= -winCp)
    return "lost";
  if (value <= -noWinCp)
    return "hard";
  return "balanced";
}
function focusAdvice(verdict) {
  switch (verdict) {
    case "winning":
      return "مسیر برنده طبق ارزیابی Stockfish";
    case "advantage":
      return "برتری نسبی؛ بهترین ادامهٔ موجود";
    case "balanced":
      return "موقعیت مساوی؛ حفظ تعادل و تلاش برای فرصت";
    case "hard":
      return "موقعیت دشوار؛ بهترین تلاش برای بازگشت";
    case "lost":
      return "با بازی بهینهٔ موتور، پیروزی یافت نشد";
    case "mate-for":
      return "مات به نفع رنگ هدف";
    case "mate-against":
      return "خطر مات؛ بهترین دفاع لازم است";
  }
}
function isTargetMistake(move, targetColor) {
  return move.color === targetColor && MISTAKE_QUALITIES.has(move.quality);
}
function focusColorLabel(color) {
  return color === "w" ? "سفید" : "سیاه";
}

// src/shared/playStrength.ts
var PLAY_LEVEL_MIN = 400;
var PLAY_LEVEL_MAX = 3150;
var PLAY_LEVEL_STEP = 50;
var PLAY_LEVELS = Array.from({ length: (PLAY_LEVEL_MAX - PLAY_LEVEL_MIN) / PLAY_LEVEL_STEP + 1 }, (_, index) => PLAY_LEVEL_MIN + index * PLAY_LEVEL_STEP);
function isPlayLevel(value) {
  return value === "max" || typeof value === "number" && Number.isInteger(value) && value >= PLAY_LEVEL_MIN && value <= PLAY_LEVEL_MAX && (value - PLAY_LEVEL_MIN) % PLAY_LEVEL_STEP === 0;
}
function shouldShowPlayArrows(options) {
  if (!options.playEnabled || !options.showArrows || options.autoApply || !options.hasArrows) {
    return false;
  }
  return options.mode === "pvp" || options.turn === options.humanColor;
}

// src/shared/orientation.ts
var BOARD_FILES = "abcdefgh";
function normalizePlayerColor(value) {
  return value === "b" ? "b" : "w";
}
function squareFromViewIndex(index, playerColor) {
  const safe = Number.isFinite(index) ? Math.max(0, Math.min(63, Math.floor(index))) : 0;
  const row = Math.floor(safe / 8);
  const column = safe % 8;
  const rank = playerColor === "w" ? 8 - row : row + 1;
  const file = BOARD_FILES[playerColor === "w" ? column : 7 - column] ?? "a";
  return `${file}${rank}`;
}
function orderedSquares(playerColor) {
  return Array.from({ length: 64 }, (_, index) => squareFromViewIndex(index, playerColor));
}
function squareCenter(square, playerColor) {
  const file = BOARD_FILES.indexOf(square[0] ?? "a");
  const rank = Number(square[1] ?? "1");
  const column = playerColor === "w" ? file : 7 - file;
  const row = playerColor === "w" ? 8 - rank : rank - 1;
  return { x: column * 100 + 50, y: row * 100 + 50 };
}
function coordinateFor(square, playerColor) {
  const file = square[0] ?? "";
  const rank = Number(square[1]);
  return {
    file: rank === (playerColor === "w" ? 1 : 8) ? file : null,
    rank: file === (playerColor === "w" ? "a" : "h") ? String(rank) : null
  };
}
function boardOrientationFromRecord(record) {
  if (record.boardOrientation === "w" || record.boardOrientation === "b") {
    return record.boardOrientation;
  }
  return record.playerColor === "b" ? "b" : "w";
}

// src/shared/navigation.ts
function navigationDisabled(input) {
  if (input.locked) {
    return { first: true, prev: true, next: true, last: true };
  }
  const atStart = !Number.isFinite(input.cursor) || input.cursor <= 0;
  const atEnd = !Number.isFinite(input.moveCount) || input.cursor >= input.moveCount;
  return {
    first: atStart,
    prev: atStart && !input.inPreview,
    next: atEnd,
    last: atEnd
  };
}

// web/boardPattern.ts
function isLightSquare(fileIndex, rank) {
  return (fileIndex + rank) % 2 === 0;
}
function grainClass(fileIndex, rank) {
  return `grain-${(fileIndex * 3 + rank * 5) % 4}`;
}

// web/app.ts
var game = new ChessGame;
var el = (id) => document.getElementById(id);
var boardEl = el("board");
var boardColumn = el("board-column");
var statusEl = el("status");
var engineBadge = el("engine-badge");
var btnMenu = el("btn-menu");
var appMenu = el("app-menu");
var blackPlayer = el("player-black");
var whitePlayer = el("player-white");
var moveListEl = el("move-list");
var analysisBody = el("analysis-body");
var evalWhite = el("eval-white");
var evalLabel = el("eval-label");
var previewBar = el("preview-bar");
var previewText = el("preview-text");
var promotionModal = el("promotion-modal");
var reviewBar = el("review-bar");
var reviewInfo = el("review-info");
var reviewFirst = el("review-first");
var reviewPrev = el("review-prev");
var reviewNext = el("review-next");
var reviewLast = el("review-last");
var savedList = el("saved-list");
var savedCount = el("saved-count");
var savedMessage = el("saved-message");
var saveModal = el("save-modal");
var btnSaveBoard = el("btn-save-board");
var saveName = el("save-name");
var renameModal = el("rename-modal");
var renameInput = el("rename-input");
var btnRenameConfirm = el("btn-rename-confirm");
var btnRenameCancel = el("btn-rename-cancel");
var saveWhite = el("save-white");
var saveBlack = el("save-black");
var saveResult = el("save-result");
var confirmModal = el("confirm-modal");
var confirmText = el("confirm-text");
var pgnFile = el("pgn-file");
var newGameModal = el("new-game-modal");
var settingPlayerColor = el("setting-player-color");
var settingTargetColor = el("setting-target-color");
var settingBoardSkin = el("setting-board-skin");
var boardSkinPreview = el("board-skin-preview");
var targetFocusBadge = el("target-focus-badge");
var newGameTime = el("new-game-time");
var newGameCustom = el("new-game-custom");
var customTimeField = el("custom-time-field");
var newGameIncrement = el("new-game-increment");
var timeControlSummary = el("time-control-summary");
var btnClock = el("btn-clock");
var clockIcon = el("clock-icon");
var clockAction = el("clock-action");
var settingWakeLock = el("setting-wake-lock");
var wakeLockStatus = el("wake-lock-status");
var settingPlayEnabled = el("setting-play-enabled");
var settingPlayMode = el("setting-play-mode");
var playHumanColorField = el("play-human-color-field");
var playPlayerLevelLabel = el("play-player-level-label");
var playOpponentLevelLabel = el("play-opponent-level-label");
var settingPlayHumanColor = el("setting-play-human-color");
var settingPlayPlayerLevel = el("setting-play-player-level");
var settingPlayOpponentLevel = el("setting-play-opponent-level");
var playStatusEl = el("play-status");
var btnPlayStop = el("btn-play-stop");
var gameAnalysisModeSelect = el("game-analysis-mode");
var gameAnalysisStart = el("btn-game-analysis-start");
var gameAnalysisStop = el("btn-game-analysis-stop");
var gameAnalysisProgressBox = el("game-analysis-progress");
var gameAnalysisProgressBar = el("game-analysis-progress-bar");
var gameAnalysisProgressText = el("game-analysis-progress-text");
var gameAnalysisMessage = el("game-analysis-message");
var gameAnalysisSummary = el("game-analysis-summary");
var gameAnalysisCurrent = el("game-analysis-current");
var gameAnalysisMoves = el("game-analysis-moves");
var selected = null;
var targets = [];
var analysis = null;
var analyzing = false;
var showArrows = true;
var showAnalysis = true;
var showHistory = true;
var previewFen = null;
var previewPv = [];
var previewTitle = "";
var requestSeq = 0;
var analysisController = null;
var promotionTarget = null;
var savedGames = [];
var activeGameId = null;
var reviewReturn = null;
var pendingDeleteId = null;
var busySave = false;
var busyImport = false;
var GAME_ANALYSIS_MODE_KEY = "chessai.gameAnalysisMode";
function storedGameAnalysisMode() {
  try {
    return localStorage.getItem(GAME_ANALYSIS_MODE_KEY) === "deep" ? "deep" : "fast";
  } catch {
    return "fast";
  }
}
var PLAYER_COLOR_KEY = "chessai.playerColor";
function storedPlayerColor() {
  try {
    return normalizePlayerColor(localStorage.getItem(PLAYER_COLOR_KEY));
  } catch {
    return "w";
  }
}
var preferredPlayerColor = storedPlayerColor();
var playerColor = preferredPlayerColor;
var savedBoardOrientation = null;
function applyBoardOrientation() {
  const orientation = activeGameId && savedBoardOrientation ? savedBoardOrientation : playerColor;
  boardColumn.classList.toggle("flipped", orientation === "b");
  settingPlayerColor.value = orientation;
}
var TARGET_COLOR_KEY = "chessai.targetColor";
function storedTargetColor(fallback) {
  try {
    const raw = localStorage.getItem(TARGET_COLOR_KEY);
    return raw === "w" || raw === "b" ? raw : fallback;
  } catch {
    return fallback;
  }
}
var targetColor = storedTargetColor(preferredPlayerColor);
var BOARD_SKIN_KEY = "chessai.boardSkin";
var BOARD_SKINS = ["classic", "wooden", "legacy"];
function storedBoardSkin() {
  try {
    const raw = localStorage.getItem(BOARD_SKIN_KEY);
    return BOARD_SKINS.includes(raw) ? raw : "classic";
  } catch {
    return "classic";
  }
}
var boardSkin = storedBoardSkin();
function pieceSrc(color, type) {
  const folder = boardSkin === "legacy" ? "pieces" : `skins/${boardSkin}`;
  return `/assets/${folder}/${color}${type}.svg`;
}
var PLAY_ENABLED_KEY = "chessai.play.enabled";
var PLAY_PLAYER_LEVEL_KEY = "chessai.play.playerLevel";
var PLAY_OPPONENT_LEVEL_KEY = "chessai.play.opponentLevel";
var PLAY_HUMAN_COLOR_KEY = "chessai.play.humanColor";
var PLAY_MODE_KEY = "chessai.play.mode";
function storedPlayLevel(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === "max")
      return "max";
    const value = Number(raw);
    return isPlayLevel(value) ? value : fallback;
  } catch {
    return fallback;
  }
}
var playEnabled = false;
var playGame = null;
var playGameId = null;
function isPlayView() {
  return playEnabled && playGame !== null && activeGameId === null;
}
function currentSession() {
  return { activeGameId, playGameId, playEnabled };
}
function applySession(next) {
  activeGameId = next.activeGameId;
  playGameId = next.playGameId;
  playEnabled = next.playEnabled;
  settingPlayEnabled.checked = next.playEnabled;
}
var playResumeClock = null;
var playResumeMoveCount = 0;
var currentSavedName = null;
var pendingRenameId = null;
var clockPausedBeforePlay = false;
var playPlayerLevel = storedPlayLevel(PLAY_PLAYER_LEVEL_KEY, 400);
var playOpponentLevel = storedPlayLevel(PLAY_OPPONENT_LEVEL_KEY, 400);
function storedPlayHumanColor() {
  try {
    const raw = localStorage.getItem(PLAY_HUMAN_COLOR_KEY);
    return raw === "b" ? "b" : "w";
  } catch {
    return "w";
  }
}
var playHumanColor = storedPlayHumanColor();
function storedPlayMode() {
  try {
    return localStorage.getItem(PLAY_MODE_KEY) === "pvp" ? "pvp" : "ai";
  } catch {
    return "ai";
  }
}
var playMode = storedPlayMode();
function updatePlayModeUi() {
  settingPlayMode.value = playMode;
  playHumanColorField.hidden = playMode === "pvp";
  settingPlayHumanColor.hidden = playMode === "pvp";
  playPlayerLevelLabel.textContent = playMode === "pvp" ? "قدرت مهره سفید (سطح هدف تقریبی)" : "قدرت بازیکن (سطح هدف تقریبی)";
  playOpponentLevelLabel.textContent = playMode === "pvp" ? "قدرت مهره سیاه (سطح هدف تقریبی)" : "قدرت حریف (سطح هدف تقریبی)";
}
var playBusy = false;
var playPolling = false;
var playTimer = null;
var playSeq = 0;
var playAutoApply = false;
var playArrows = [];
var playMessage = "";
function persistPlayLevel(key, value) {
  try {
    localStorage.setItem(key, String(value));
  } catch {}
}
function persistPlayEnabled(enabled) {
  try {
    localStorage.setItem(PLAY_ENABLED_KEY, enabled ? "1" : "0");
  } catch {}
}
function fillPlayLevelSelect(select, value) {
  select.innerHTML = [...PLAY_LEVELS].map((level) => `<option value="${level}">${persianDigits(level)}</option>`).join("") + `<option value="max">حداکثر قدرت Stockfish</option>`;
  select.value = String(value);
}
function playLevelForTurn() {
  const turn = playGame?.snapshot().turn ?? "w";
  if (playMode === "pvp") {
    return turn === "w" ? playPlayerLevel : playOpponentLevel;
  }
  return turn === playHumanColor ? playPlayerLevel : playOpponentLevel;
}
function persistTargetColor(color) {
  try {
    localStorage.setItem(TARGET_COLOR_KEY, color);
  } catch {}
}
var CLOCK_CONFIG_KEY = "chessai.clockConfig";
var WAKE_LOCK_KEY = "chessai.wakeLock";
function storedClockConfig() {
  try {
    return normalizeClockConfig(JSON.parse(localStorage.getItem(CLOCK_CONFIG_KEY) ?? "null"));
  } catch {
    return normalizeClockConfig(null);
  }
}
function storedWakeLockEnabled() {
  try {
    return localStorage.getItem(WAKE_LOCK_KEY) === "1";
  } catch {
    return false;
  }
}
function persistClockConfig(config) {
  try {
    localStorage.setItem(CLOCK_CONFIG_KEY, JSON.stringify(config));
  } catch {}
}
function persistWakeLockEnabled(enabled) {
  try {
    localStorage.setItem(WAKE_LOCK_KEY, enabled ? "1" : "0");
  } catch {}
}
var preferredClockConfig = storedClockConfig();
var clock = createClock(preferredClockConfig, Date.now());
var clockPausedByUser = false;
var clockWinner = null;
var clockTimer = null;
var wakeLockEnabled = storedWakeLockEnabled();
var wakeLockHeld = false;
var wakeLockDetail = "در حال بررسی…";
var EMPTY_GAME_ANALYSIS_PROGRESS = {
  jobId: null,
  active: false,
  processed: 0,
  total: 0,
  cancelled: false,
  done: false,
  saved: false,
  error: null,
  result: null
};
var gameAnalysisMode = storedGameAnalysisMode();
var busyGameAnalysis = false;
var gameAnalysisProgress = { ...EMPTY_GAME_ANALYSIS_PROGRESS };
var gameAnalysisResult = null;
var gameAnalysisTimer = null;
var gameAnalysisPolling = false;
var cachedAnalysisSeq = 0;
var FILES = "abcdefgh";
var DIGITS2 = "۰۱۲۳۴۵۶۷۸۹";
var PIECE_LABELS = {
  wp: "سرباز سفید",
  wn: "اسب سفید",
  wb: "فیل سفید",
  wr: "رخ سفید",
  wq: "وزیر سفید",
  wk: "شاه سفید",
  bp: "سرباز سیاه",
  bn: "اسب سیاه",
  bb: "فیل سیاه",
  br: "رخ سیاه",
  bq: "وزیر سیاه",
  bk: "شاه سیاه"
};
function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (char) => {
    if (char === "&")
      return "&amp;";
    if (char === "<")
      return "&lt;";
    if (char === ">")
      return "&gt;";
    if (char === '"')
      return "&quot;";
    return "&#39;";
  });
}
function persianDigits(value) {
  return String(value).replace(/[0-9]/g, (digit) => DIGITS2[Number(digit)] ?? digit);
}
function formatSavedDate(iso) {
  try {
    return new Intl.DateTimeFormat("fa-IR", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}
function currentNames() {
  const active = savedGames.find((item) => item.id === activeGameId);
  return {
    white: active?.white || saveWhite.value.trim() || "سفید",
    black: active?.black || saveBlack.value.trim() || "سیاه"
  };
}
function reviewText(snapshot) {
  const active = savedGames.find((item) => item.id === activeGameId);
  const ply = snapshot.cursor;
  const move = ply > 0 ? snapshot.moves[ply - 1] : null;
  const moveLabel = move ? `${persianDigits(Math.ceil(ply / 2))}${ply % 2 === 1 ? "." : "..."} ${move.san}` : "ابتدای بازی";
  const prefix = active ? `بازبینی: ${active.white} – ${active.black} · ${active.result}` : "بازبینی PGN";
  return `${prefix} · ${moveLabel} · حرکت ${persianDigits(ply)} از ${persianDigits(snapshot.moves.length)}`;
}
function showSavedMessage(text, isError = false) {
  savedMessage.textContent = text;
  savedMessage.classList.toggle("error", isError);
  savedMessage.hidden = false;
}
async function apiErrorMessage(response) {
  try {
    const data = await response.json();
    return data.error ?? "خطای نامشخص سرور محلی.";
  } catch {
    return "خطای نامشخص سرور محلی.";
  }
}
function sideName(side) {
  return side === "w" ? "سفید" : "سیاه";
}
var QUALITY_LABELS = {
  brilliant: "درخشان",
  best: "بهترین",
  excellent: "عالی",
  good: "خوب",
  inaccuracy: "نادقیق",
  mistake: "اشتباه",
  blunder: "اشتباه بزرگ",
  "missed-win": "فرصت برد ازدسترفته",
  book: "تئوری",
  forced: "اجباری"
};
function qualityClass(quality) {
  return `q-${quality}`;
}
function whiteScoreText(score) {
  if (score.kind === "mate") {
    return score.value > 0 ? `+M${Math.abs(score.value)}` : `-M${Math.abs(score.value)}`;
  }
  return `${score.value > 0 ? "+" : ""}${(score.value / 100).toFixed(2)}`;
}
function whiteScorePercent(score) {
  if (score.kind === "mate")
    return score.value > 0 ? 94 : 6;
  return Math.max(6, Math.min(94, 50 + score.value * 0.035));
}
function showGameAnalysisMessage(text, isError = false) {
  gameAnalysisMessage.textContent = text;
  gameAnalysisMessage.classList.toggle("error", isError);
  gameAnalysisMessage.hidden = false;
}
function clearGameAnalysisMessage() {
  gameAnalysisMessage.hidden = true;
  gameAnalysisMessage.textContent = "";
}
function stopGameAnalysisPolling() {
  if (gameAnalysisTimer !== null) {
    window.clearInterval(gameAnalysisTimer);
    gameAnalysisTimer = null;
  }
  gameAnalysisPolling = false;
}
function resetGameAnalysis(stopActive = true) {
  cachedAnalysisSeq++;
  if (stopActive && gameAnalysisProgress.active)
    stopGameAnalysis();
  stopGameAnalysisPolling();
  gameAnalysisResult = null;
  gameAnalysisProgress = { ...EMPTY_GAME_ANALYSIS_PROGRESS };
  clearGameAnalysisMessage();
}
function findPiece(board, square) {
  const file = FILES.indexOf(square[0] ?? "a");
  const rank = Number(square[1] ?? "1");
  return board[8 - rank]?.[file] ?? null;
}
function displayBoard(source = playEnabled && playGame ? playGame : game) {
  if (!previewFen)
    return source.getBoard();
  const temp = new Chess(previewFen);
  return temp.board().map((row) => row.map((piece) => piece ? { square: piece.square, type: piece.type, color: piece.color } : null));
}
function uciToSan(fen, moves) {
  try {
    const temp = new Chess(fen);
    const sans = [];
    for (const uci of moves) {
      const played = temp.move(uciToDescriptor(uci));
      sans.push(played.san);
    }
    return sans.join(" ");
  } catch {
    return moves.join(" ");
  }
}
function scoreText(score, sideToMove) {
  if (score.kind === "mate") {
    const whiteMate = sideToMove === "w" ? score.value : -score.value;
    return {
      white: whiteMate > 0 ? `+M${whiteMate}` : `-M${Math.abs(whiteMate)}`,
      plain: `M${score.value}`
    };
  }
  const whiteCp = sideToMove === "w" ? score.value : -score.value;
  const sign = whiteCp > 0 ? "+" : "";
  return {
    white: `${sign}${(whiteCp / 100).toFixed(2)}`,
    plain: `${score.value > 0 ? "+" : ""}${(score.value / 100).toFixed(2)}`
  };
}
function evalPercent(score, sideToMove) {
  if (!score)
    return 50;
  if (score.kind === "mate") {
    const whiteMate = sideToMove === "w" ? score.value : -score.value;
    return whiteMate > 0 ? 94 : 6;
  }
  const whiteCp = sideToMove === "w" ? score.value : -score.value;
  return Math.max(6, Math.min(94, 50 + whiteCp * 0.035));
}
function clearSelection() {
  selected = null;
  targets = [];
}
function exitPreview() {
  previewFen = null;
  previewPv = [];
  previewTitle = "";
}
function clockText(side) {
  const view = clockView(clock, Date.now());
  return persianDigits(formatClock(side === "w" ? view.whiteMs : view.blackMs));
}
function updateClockLabels() {
  const view = clockView(clock, Date.now());
  document.querySelectorAll("[data-clock]").forEach((node) => {
    const side = node.dataset.clock === "b" ? "b" : "w";
    const ms = side === "w" ? view.whiteMs : view.blackMs;
    node.textContent = persianDigits(formatClock(ms));
    node.classList.toggle("running", view.running && view.active === side);
    node.classList.toggle("low", ms <= 20000 && ms > 0);
    node.classList.toggle("flagged", ms <= 0);
  });
}
function applyClockWinner() {
  if (!clock.winner)
    return;
  clockWinner = clock.winner;
  clockPausedByUser = true;
  saveResult.value = clockWinner === "w" ? "1-0" : "0-1";
}
function applyPlayClockForMove(mover) {
  clock = applyMoveClock(clock, mover, Date.now());
  applyClockWinner();
}
function shouldClockRun(snapshot) {
  return !clockWinner && !activeGameId && !previewFen && !snapshot.isGameOver && snapshot.cursor === snapshot.moves.length;
}
function syncClockActivity(snapshot) {
  if (!shouldClockRun(snapshot) || clockPausedByUser) {
    if (clock.running)
      clock = pauseClock(clock, Date.now());
    return;
  }
  if (!clock.running) {
    clock = resumeClock(clock, Date.now());
    applyClockWinner();
  }
}
function flagCurrentClock() {
  clock = flagClock(clock, Date.now());
  applyClockWinner();
  renderAll();
}
function tickClock() {
  if (!clock.running || clock.deadlineAt === null)
    return;
  const view = clockView(clock, Date.now());
  updateClockLabels();
  if (view.active && (view.active === "w" ? view.whiteMs : view.blackMs) <= 0) {
    flagCurrentClock();
  }
}
function startClockTicker() {
  if (clockTimer !== null)
    return;
  clockTimer = window.setInterval(tickClock, 200);
}
function selectedClockConfig() {
  const preset = newGameTime.value;
  const minutes = preset === "custom" ? Number(newGameCustom.value) : Number(preset) / 60;
  return normalizeClockConfig({
    initialSeconds: minutes * 60,
    incrementSeconds: Number(newGameIncrement.value)
  });
}
function updateTimeControlUi() {
  customTimeField.hidden = newGameTime.value !== "custom";
  const config = selectedClockConfig();
  timeControlSummary.textContent = `${persianDigits(Math.round(config.initialSeconds / 60))} دقیقه + ${persianDigits(config.incrementSeconds)} ثانیه`;
}
function renderWakeLockStatus(view) {
  if (view) {
    wakeLockHeld = view.held;
    wakeLockDetail = view.detail;
  }
  settingWakeLock.checked = wakeLockEnabled;
  wakeLockStatus.textContent = wakeLockEnabled ? wakeLockDetail : `غیرفعال — ${wakeLockDetail}`;
  wakeLockStatus.className = `wake-lock-status${wakeLockHeld ? " active" : ""}`;
}
async function refreshWakeLockStatus() {
  try {
    const response = await api.wakeLockStatus();
    const data = await response.json();
    renderWakeLockStatus(data.wakeLock ?? null);
  } catch {
    wakeLockDetail = "وضعیت قفل بیداری در دسترس نیست؛ تحلیل بدون آن ادامه مییابد.";
    renderWakeLockStatus(null);
  }
}
async function setWakeLock(active) {
  if (active && !wakeLockEnabled)
    return;
  try {
    const response = await api.setWakeLock(active);
    const data = await response.json();
    if (data.wakeLock)
      renderWakeLockStatus(data.wakeLock);
  } catch {}
}
function renderPlayers(snapshot) {
  const turn = snapshot.turn;
  const statusFor = (side) => snapshot.isCheckmate && turn === side ? "کیش و مات" : snapshot.inCheck && turn === side ? "کیش" : "";
  const names = currentNames();
  blackPlayer.classList.toggle("active", turn === "b" && !previewFen);
  whitePlayer.classList.toggle("active", turn === "w" && !previewFen);
  blackPlayer.innerHTML = `
    <span class="avatar black-avatar">♟</span>
    <div class="player-info"><strong>${escapeHtml(names.black)}</strong><span class="player-time" data-clock="b" dir="ltr">${clockText("b")}</span></div>
    <span class="player-state">${statusFor("b")}</span>`;
  whitePlayer.innerHTML = `
    <span class="avatar white-avatar">♙</span>
    <div class="player-info"><strong>${escapeHtml(names.white)}</strong><span class="player-time" data-clock="w" dir="ltr">${clockText("w")}</span></div>
    <span class="player-state">${statusFor("w")}</span>`;
  updateClockLabels();
}
function renderStatus(snapshot) {
  if (previewFen) {
    statusEl.textContent = `در حال مشاهده: ${previewTitle}`;
    statusEl.className = "status preview";
    return;
  }
  if (clockWinner) {
    statusEl.textContent = `پایان زمان — ${sideName(clockWinner)} برنده`;
    statusEl.className = "status timeout";
    return;
  }
  let text = `نوبت ${sideName(snapshot.turn)}`;
  if (snapshot.status === "check")
    text = `کیش — نوبت ${sideName(snapshot.turn)}`;
  else if (snapshot.status === "checkmate")
    text = `کیش و مات — ${sideName(snapshot.turn === "w" ? "b" : "w")} برنده`;
  else if (snapshot.status === "stalemate")
    text = "پات — تساوی";
  else if (snapshot.status === "draw")
    text = "تساوی";
  statusEl.textContent = text;
  statusEl.className = `status ${snapshot.status}`;
}
function renderBoard(snapshot, overlayArrows) {
  const board = displayBoard();
  const targetSquares = new Set(targets.map((move) => move.slice(2, 4)));
  const last = !previewFen && snapshot.currentMoveIndex >= 0 ? snapshot.moves[snapshot.currentMoveIndex] : null;
  const checkSquare = (() => {
    if (!snapshot.inCheck || previewFen)
      return null;
    for (let r = 0;r < 8; r++) {
      for (let f = 0;f < 8; f++) {
        const piece = board[r]?.[f];
        if (piece?.type === "k" && piece.color === snapshot.turn)
          return piece.square;
      }
    }
    return null;
  })();
  let html = "";
  for (const square of orderedSquares(playerColor)) {
    const fileIndex = FILES.indexOf(square[0] ?? "a");
    const rank = Number(square[1] ?? "1");
    const piece = board[8 - rank]?.[fileIndex] ?? null;
    const classes = ["square", isLightSquare(fileIndex, rank) ? "light" : "dark", grainClass(fileIndex, rank)];
    if (selected === square)
      classes.push("selected");
    if (targetSquares.has(square))
      classes.push("target");
    if (last && (last.from === square || last.to === square))
      classes.push("last-move");
    if (checkSquare === square)
      classes.push("check");
    const labels = coordinateFor(square, playerColor);
    const coordinate = [
      labels.file ? `<span class="coord file">${labels.file}</span>` : "",
      labels.rank ? `<span class="coord rank">${labels.rank}</span>` : ""
    ].join("");
    html += `<div class="${classes.join(" ")}" data-square="${square}">
      ${piece ? `<img src="${pieceSrc(piece.color, piece.type)}" alt="${PIECE_LABELS[`${piece.color}${piece.type}`] ?? "مهره"}" draggable="false">` : ""}
      ${coordinate}
    </div>`;
  }
  boardEl.innerHTML = html + (overlayArrows ?? renderArrows(snapshot));
}
function renderArrows(snapshot) {
  if (!showArrows || previewFen || !analysis?.ok)
    return "";
  const moves = analysisArrowMoves(analysis.lines, snapshot.fen, analysis.fen);
  if (moves.length === 0)
    return "";
  const colors = ["#4ade80", "#facc15", "#60a5fa"];
  const offsets = [0, -12, 12];
  const defs = colors.map((color, i) => `<marker id="arrow-${i}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="${color}" opacity="0.95"/></marker>`).join("");
  const lines = moves.map((move, i) => {
    const from = squareCenter(move.slice(0, 2), playerColor);
    const to = squareCenter(move.slice(2, 4), playerColor);
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const length = Math.hypot(dx, dy) || 1;
    const offset = offsets[i] ?? 0;
    const ox = -dy / length * offset;
    const oy = dx / length * offset;
    return `<line x1="${from.x + ox}" y1="${from.y + oy}" x2="${to.x + ox}" y2="${to.y + oy}" stroke="${colors[i]}" stroke-width="12" stroke-linecap="round" opacity="0.9" marker-end="url(#arrow-${i})"/>`;
  }).join("");
  return `<svg class="arrows" viewBox="0 0 800 800" aria-hidden="true"><defs>${defs}</defs>${lines}</svg>`;
}
function moveMarker(ply) {
  const analyzed = gameAnalysisResult?.moves[ply - 1];
  if (!analyzed)
    return "";
  return `<span class="move-marker ${qualityClass(analyzed.quality)}" title="${QUALITY_LABELS[analyzed.quality]}">●</span>`;
}
function renderMoveList(snapshot) {
  const moves = snapshot.moves;
  if (moves.length === 0) {
    moveListEl.innerHTML = `<div class="empty">هنوز حرکتی ثبت نشده است.</div>`;
    return;
  }
  let html = "";
  for (let i = 0;i < moves.length; i += 2) {
    const white = moves[i];
    const black = moves[i + 1];
    html += `<div class="move-row">
      <span class="move-no">${persianDigits(i / 2 + 1)}.</span>
      ${white ? `<button class="move ${snapshot.cursor === i + 1 ? "current" : ""}" data-ply="${i + 1}">${moveMarker(i + 1)}${escapeHtml(white.san)}</button>` : "<span></span>"}
      ${black ? `<button class="move ${snapshot.cursor === i + 2 ? "current" : ""}" data-ply="${i + 2}">${moveMarker(i + 2)}${escapeHtml(black.san)}</button>` : "<span></span>"}
    </div>`;
  }
  moveListEl.innerHTML = html;
}
function renderEval(snapshot) {
  const candidate = gameAnalysisResult && !previewFen && snapshot.cursor > 0 ? gameAnalysisResult.moves[snapshot.cursor - 1] : undefined;
  const reviewed = candidate?.afterFen === snapshot.fen ? candidate : undefined;
  if (reviewed) {
    evalWhite.style.height = `${whiteScorePercent(reviewed.afterWhite)}%`;
    evalLabel.textContent = whiteScoreText(reviewed.afterWhite);
    return;
  }
  if (!analysis || !analysis.ok || analysis.lines.length === 0) {
    evalWhite.style.height = "50%";
    evalLabel.textContent = "—";
    return;
  }
  const sideToMove = new Chess(analysis.fen ?? snapshot.fen).turn();
  const top = analysis.lines[0];
  const percent = evalPercent(top.score, sideToMove);
  evalWhite.style.height = `${percent}%`;
  evalLabel.textContent = scoreText(top.score, sideToMove).white;
}
function renderAnalysis(snapshot) {
  renderEval(snapshot);
  if (!showAnalysis)
    return;
  if (analyzing) {
    analysisBody.innerHTML = `<div class="analyzing"><span class="spinner"></span> در حال تحلیل با Stockfish…</div>`;
    return;
  }
  if (!analysis) {
    analysisBody.innerHTML = `<div class="empty">برای شروع تحلیل، یک حرکت ثبت کنید.</div>`;
    return;
  }
  if (!analysis.ok) {
    analysisBody.innerHTML = `<div class="engine-error"><strong>خطای موتور</strong><p>${escapeHtml(analysis.error)}</p></div>`;
    return;
  }
  if (analysis.lines.length === 0) {
    analysisBody.innerHTML = `<div class="empty">پاسخی از موتور دریافت نشد.</div>`;
    return;
  }
  const baseFen = analysis.fen ?? game.getFen();
  const sideToMove = new Chess(baseFen).turn();
  const best = analysis.lines[0];
  const labels = ["بهترین حرکت", "پیشنهاد دوم", "پیشنهاد سوم"];
  const colors = ["green", "yellow", "blue"];
  const targetTurn = sideToMove === targetColor;
  const bestVerdict = focusVerdict(best.score, sideToMove, targetColor);
  const cards = analysis.lines.slice(0, 3).map((line, index) => {
    const first = line.pv[0] ?? analysis.bestmove ?? "—";
    const san = uciToSan(baseFen, line.pv);
    const score = scoreText(line.score, sideToMove);
    const verdict = focusVerdict(line.score, sideToMove, targetColor);
    return `<button class="suggestion ${colors[index]}" data-pv="${line.pv.join(" ")}">
        <span class="rank-dot"></span>
        <span class="suggestion-main">
          <strong>${labels[index]}</strong>
          <span class="pv">${san || first}</span>
          <small>عمق ${line.depth}</small>
          <small class="focus-line">دید ${focusColorLabel(targetColor)}: ${escapeHtml(focusScoreText(line.score, sideToMove, targetColor))} · ${escapeHtml(focusAdvice(verdict))}</small>
        </span>
        <span class="score">${score.white}</span>
      </button>`;
  }).join("");
  analysisBody.innerHTML = `
    <div class="focus-note" data-target="${targetColor}">
      رنگ هدف: <strong>${focusColorLabel(targetColor)}</strong> ·
      ${targetTurn ? "نوبت رنگ هدف — پیشنهادها مستقیماً برای رنگ هدفاند" : "نوبت حریف — پیشنهادها حرکات حریفاند و دید رنگ هدف در نوار نشان داده میشود"}
      <span class="focus-verdict">${escapeHtml(focusAdvice(bestVerdict))}</span>
    </div>
    <div class="analysis-summary">
      <div><span class="label">ارزیابی</span><strong>${scoreText(best.score, sideToMove).white}</strong></div>
      <div><span class="label">دید هدف</span><strong>${escapeHtml(focusScoreText(best.score, sideToMove, targetColor))}</strong></div>
      <div><span class="label">برتری</span><strong>${best.score.kind === "mate" ? "مات" : best.score.value > 0 ? sideToMove : sideToMove === "w" ? "سیاه" : "سفید"}</strong></div>
      <div><span class="label">عمق</span><strong>${analysis.depth}</strong></div>
      <div><span class="label">زمان</span><strong>${analysis.elapsedMs}ms</strong></div>
    </div>
    <div class="best-line">بهترین: <strong>${uciToSan(baseFen, best.pv)}</strong></div>
    <div class="suggestions">${cards}</div>
    <div class="engine-path">${analysis.enginePath}</div>`;
}
function summaryCell(label, value) {
  return `<div class="summary-cell"><span>${label}</span><strong>${value}</strong></div>`;
}
function renderGameAnalysisProgress(progress) {
  gameAnalysisStart.disabled = busyGameAnalysis || progress.active || game.getHistory().length === 0;
  gameAnalysisStop.disabled = !progress.active;
  gameAnalysisProgressBox.hidden = !progress.active;
  if (progress.active) {
    const percent = progress.total > 0 ? progress.processed / progress.total * 100 : 0;
    gameAnalysisProgressBar.style.width = `${percent}%`;
    gameAnalysisProgressText.textContent = `بررسی حرکت ${persianDigits(progress.processed)} از ${persianDigits(progress.total)}`;
  }
}
function renderGameAnalysis(snapshot) {
  const progress = gameAnalysisProgress;
  renderGameAnalysisProgress(progress);
  if (progress.done && !progress.saved && progress.result?.gameId) {
    showGameAnalysisMessage("تحلیل کامل شد، اما ذخیرهٔ نتیجه ناموفق بود؛ نتیجه فقط در حافظه است.", true);
  } else if (progress.error) {
    showGameAnalysisMessage(progress.error, true);
  } else if (progress.cancelled && !gameAnalysisResult) {
    showGameAnalysisMessage("تحلیل متوقف شد و نتیجهای ذخیره نشد.", true);
  } else if (!gameAnalysisResult && !progress.active) {
    clearGameAnalysisMessage();
  }
  const result = gameAnalysisResult;
  if (!result) {
    gameAnalysisSummary.innerHTML = `<div class="saved-empty">هنوز تحلیلی برای این بازی وجود ندارد.</div>`;
    gameAnalysisCurrent.innerHTML = "";
    gameAnalysisMoves.innerHTML = "";
    return;
  }
  const s = result.summary;
  gameAnalysisSummary.innerHTML = [
    summaryCell("تحلیلشده", persianDigits(s.analyzedMoves)),
    summaryCell("بهترین/عالی", persianDigits(s.bestOrExcellent)),
    summaryCell("خوب", persianDigits(s.good)),
    summaryCell("نادقیق", persianDigits(s.inaccuracies)),
    summaryCell("اشتباه", persianDigits(s.mistakes)),
    summaryCell("اشتباه بزرگ", persianDigits(s.blunders)),
    summaryCell("فرصت برد", persianDigits(s.missedWins)),
    summaryCell("دقت سفید", `${persianDigits(s.accuracyWhite.toFixed(1))}%`),
    summaryCell("دقت سیاه", `${persianDigits(s.accuracyBlack.toFixed(1))}%`)
  ].join("");
  const analyzed = snapshot.cursor > 0 ? result.moves[snapshot.cursor - 1] : undefined;
  if (!analyzed) {
    gameAnalysisCurrent.innerHTML = `<div class="analysis-detail">برای دیدن جزئیات هر حرکت، از تاریخچه یا دکمههای بازبینی استفاده کنید.</div>`;
  } else {
    gameAnalysisCurrent.innerHTML = renderAnalyzedMove(analyzed);
  }
  gameAnalysisMoves.innerHTML = result.moves.map((item) => {
    const current = item.ply === snapshot.cursor ? "current" : "";
    const focused = item.color === targetColor ? "focus-target" : "";
    const mistake = isTargetMistake(item, targetColor) ? "focus-mistake" : "";
    return `<button type="button" class="analysis-move ${qualityClass(item.quality)} ${current} ${focused} ${mistake}"
        data-analysis-ply="${item.ply}" title="${QUALITY_LABELS[item.quality]}">${persianDigits(item.ply)}</button>`;
  }).join("");
}
function savedFocus(move) {
  const sideToMove = new Chess(move.afterFen).turn();
  const raw = {
    kind: move.afterWhite.kind,
    value: move.afterWhite.value * (sideToMove === "w" ? 1 : -1)
  };
  return {
    value: focusValue(raw, sideToMove, targetColor),
    verdict: focusVerdict(raw, sideToMove, targetColor),
    text: focusScoreText(raw, sideToMove, targetColor)
  };
}
function renderAnalyzedMove(move) {
  const pv = move.bestPv.length > 0 ? move.bestPv : move.bestMove ? [move.bestMove] : [];
  const pvSan = pv.length > 0 ? uciToSan(move.beforeFen, pv) : "—";
  const bestText = move.bestMove ? uciToSan(move.beforeFen, [move.bestMove]) : "—";
  const uncertain = move.uncertain ? " · موقت" : "";
  const isTarget = move.color === targetColor;
  const mistake = isTargetMistake(move, targetColor);
  const focus = savedFocus(move);
  return `<div class="analysis-detail${isTarget ? " focus-target" : ""}">
    <div class="detail-head">
      <strong dir="ltr">${persianDigits(move.moveNumber)}${move.color === "w" ? "." : "..."} ${escapeHtml(move.san)}</strong>
      <span class="${qualityClass(move.quality)}">${QUALITY_LABELS[move.quality]}${uncertain}</span>
      ${isTarget ? `<span class="focus-badge">رنگ هدف</span>` : ""}
    </div>
    <div>ارزیابی قبل: <strong dir="ltr">${whiteScoreText(move.beforeWhite)}</strong> · بعد: <strong dir="ltr">${whiteScoreText(move.afterWhite)}</strong></div>
    <div>افت برتری بازیکن: <strong dir="ltr">${persianDigits(move.cpLoss)}</strong> سانتیپاون · عمق ${persianDigits(move.depth)}</div>
    <div class="focus-line-detail">دید ${focusColorLabel(targetColor)}: <strong dir="ltr">${escapeHtml(focus.text)}</strong> · ${escapeHtml(focusAdvice(focus.verdict))}</div>
    ${mistake ? `<div class="focus-alternative">حرکت جایگزین Stockfish: <strong dir="ltr">${escapeHtml(bestText)}</strong> · ادامه: ${escapeHtml(pvSan)}</div>` : ""}
    <div>بهترین موتور: <strong dir="ltr">${escapeHtml(bestText)}</strong></div>
    <div class="pv-line">ادامه: ${escapeHtml(pvSan)}</div>
    <p>${escapeHtml(move.explanation)}</p>
    ${pv.length > 0 ? `<button type="button" data-analysis-pv="${pv.join(" ")}" data-analysis-fen="${move.beforeFen}">مشاهده ادامه پیشنهادی</button>` : ""}
  </div>`;
}
function renderToolbar(snapshot) {
  const setPressed = (id, on) => {
    el(id).setAttribute("aria-pressed", String(on));
    el(id).classList.toggle("on", on);
  };
  const nav = navigationDisabled({
    cursor: snapshot.cursor,
    moveCount: snapshot.moves.length,
    inPreview: Boolean(previewFen),
    locked: isPlayView()
  });
  el("btn-start").disabled = nav.first;
  el("btn-prev").disabled = nav.prev;
  el("btn-next").disabled = nav.next;
  el("btn-current").disabled = nav.last;
  reviewFirst.disabled = nav.first;
  reviewPrev.disabled = nav.prev;
  reviewNext.disabled = nav.next;
  reviewLast.disabled = nav.last;
  const clockFrozen = Boolean(activeGameId) || Boolean(previewFen) || Boolean(clockWinner) || snapshot.isGameOver;
  const clockRunning = clock.running && !clockPausedByUser && !clockWinner && !clockFrozen;
  btnClock.disabled = clockFrozen;
  clockIcon.textContent = clockFrozen ? "⏸" : clockRunning ? "⏸" : "▶";
  clockAction.textContent = clockFrozen ? "غیرفعال" : clockRunning ? "توقف" : "ادامه";
  btnClock.setAttribute("aria-pressed", String(clockRunning));
  btnClock.classList.toggle("on", clockRunning);
  setPressed("btn-arrows", showArrows);
  setPressed("btn-analysis", showAnalysis);
  setPressed("btn-history", showHistory);
}
function reviewNavigate(action) {
  exitPreview();
  clearSelection();
  if (action === "first")
    game.goToPly(0);
  else if (action === "prev")
    game.undo();
  else if (action === "next")
    game.redo();
  else
    game.goToPly(game.getHistory().length);
  renderAll();
  requestAnalysis();
}
function renderSavedList() {
  savedCount.textContent = `${persianDigits(savedGames.length)} بازی`;
  if (savedGames.length === 0) {
    savedList.innerHTML = `<div class="saved-empty">هنوز بازیای ذخیره نشده است.</div>`;
    return;
  }
  savedList.innerHTML = savedGames.map((item) => {
    const active = item.id === activeGameId;
    return `<article class="saved-item ${active ? "active" : ""}">
        <div class="saved-title strong">${escapeHtml(displayGameName(item.name, item.createdAt))}</div>
        <div class="saved-subtitle">${escapeHtml(item.white)} <span dir="ltr">–</span> ${escapeHtml(item.black)}</div>
        <div class="saved-result" dir="ltr">${escapeHtml(item.result)}</div>
        <div class="saved-meta">${escapeHtml(formatSavedDate(item.createdAt))} · ${persianDigits(item.moveCount)} حرکت</div>
        <div class="saved-buttons">
          <button type="button" data-action="open" data-id="${item.id}">بازبینی</button>
          <button type="button" data-action="resume" data-id="${item.id}"${["1-0", "0-1", "1/2-1/2"].includes(item.result) ? ' disabled title="بازی تمامشده قابل ادامه نیست"' : ""}>ادامه بازی</button>
          <button type="button" data-action="rename" data-id="${item.id}">تغییر نام</button>
          <button type="button" data-action="export" data-id="${item.id}">PGN</button>
          <button type="button" class="danger" data-action="delete" data-id="${item.id}">حذف</button>
        </div>
      </article>`;
  }).join("");
}
function renderBoardSkinPreview() {
  const backRank = ["r", "n", "b", "q", "k", "b", "n", "r"];
  const rows = [
    { rank: 8, color: "b" },
    { rank: 1, color: "w" }
  ];
  boardSkinPreview.innerHTML = rows.map(({ rank, color }) => `<div class="preview-row">${backRank.map((type, file) => {
    const light = isLightSquare(file, rank);
    return `<span class="preview-square ${light ? "light" : "dark"}"><img src="${pieceSrc(color, type)}" alt="${PIECE_LABELS[`${color}${type}`] ?? "مهره"}"></span>`;
  }).join("")}</div>`).join("");
}
function applyBoardSkin() {
  document.body.dataset.skin = boardSkin;
  settingBoardSkin.value = boardSkin;
  renderBoardSkinPreview();
}
function renderTargetFocus() {
  settingTargetColor.value = targetColor;
  targetFocusBadge.textContent = `رنگ هدف: ${focusColorLabel(targetColor)} — تحلیل و اشتباهات از دید ${focusColorLabel(targetColor)}`;
  targetFocusBadge.dataset.target = targetColor;
}
function renderAll() {
  if (isPlayView()) {
    renderPlayAll();
    return;
  }
  const snapshot = game.snapshot();
  syncClockActivity(snapshot);
  renderPlayers(snapshot);
  renderStatus(snapshot);
  renderBoard(snapshot);
  renderMoveList(snapshot);
  renderAnalysis(snapshot);
  renderGameAnalysis(snapshot);
  renderToolbar(snapshot);
  renderSavedList();
  applyBoardOrientation();
  renderTargetFocus();
  document.body.classList.toggle("hide-analysis", !showAnalysis);
  document.body.classList.toggle("hide-history", !showHistory);
  previewBar.hidden = !previewFen;
  if (previewFen)
    previewText.textContent = previewTitle;
  reviewBar.hidden = !activeGameId;
  if (activeGameId)
    reviewInfo.textContent = reviewText(snapshot);
  settingPlayEnabled.checked = playEnabled;
}
async function checkEngineStatus() {
  try {
    const response = await api.status();
    const status = await response.json();
    if (status.connected && status.engine) {
      engineBadge.textContent = `Stockfish متصل — ${status.engine.path.split("/").pop()}`;
      engineBadge.className = "engine-badge ok";
    } else {
      engineBadge.textContent = status.error ?? "Stockfish در دسترس نیست";
      engineBadge.className = "engine-badge error";
    }
  } catch (error) {
    engineBadge.textContent = `خطای سرور محلی: ${error instanceof Error ? error.message : error}`;
    engineBadge.className = "engine-badge error";
  }
}
async function requestAnalysis(positionOverride) {
  const seq = ++requestSeq;
  analysisController?.abort();
  analysisController = new AbortController;
  analyzing = true;
  analysis = null;
  renderAnalysis(game.snapshot());
  renderBoard(game.snapshot());
  const position = positionOverride ?? game.getEnginePosition();
  try {
    const response = await api.analyze({
      positionCommand: position.uciPositionCommand,
      fen: position.fen,
      movetime: 1200
    }, analysisController.signal);
    const data = await response.json();
    if (seq !== requestSeq)
      return;
    analysis = data;
  } catch (error) {
    if (seq !== requestSeq)
      return;
    if (error.name === "AbortError")
      return;
    analysis = { ok: false, error: error instanceof Error ? error.message : String(error) };
  } finally {
    if (seq === requestSeq) {
      analyzing = false;
      renderAll();
    }
  }
}
function startGameAnalysisPolling() {
  stopGameAnalysisPolling();
  gameAnalysisTimer = window.setInterval(() => {
    pollGameAnalysis();
  }, 700);
}
async function pollGameAnalysis() {
  if (gameAnalysisPolling || !gameAnalysisProgress.active)
    return;
  gameAnalysisPolling = true;
  try {
    const response = await api.gameAnalysisStatus();
    if (!response.ok)
      throw new Error(await apiErrorMessage(response));
    const data = await response.json();
    gameAnalysisProgress = data.progress;
    let terminal = false;
    if (data.progress.done) {
      gameAnalysisResult = data.progress.result;
      stopGameAnalysisPolling();
      setWakeLock(false);
      terminal = true;
    } else if (!data.progress.active && data.progress.error) {
      gameAnalysisResult = null;
      stopGameAnalysisPolling();
      setWakeLock(false);
      terminal = true;
    }
    if (terminal)
      renderGameAnalysis(game.snapshot());
    else
      renderGameAnalysisProgress(data.progress);
  } catch (error) {
    stopGameAnalysisPolling();
    setWakeLock(false);
    gameAnalysisProgress = {
      ...gameAnalysisProgress,
      active: false,
      done: false,
      saved: false,
      error: `خطا در دریافت پیشرفت تحلیل: ${error instanceof Error ? error.message : error}`
    };
    renderGameAnalysis(game.snapshot());
  } finally {
    gameAnalysisPolling = false;
  }
}
async function startGameAnalysis() {
  if (busyGameAnalysis || gameAnalysisProgress.active)
    return;
  const total = game.getHistory().length;
  if (total === 0) {
    showGameAnalysisMessage("هیچ حرکتی برای تحلیل وجود ندارد.", true);
    return;
  }
  busyGameAnalysis = true;
  clearGameAnalysisMessage();
  gameAnalysisResult = null;
  renderAll();
  try {
    const response = await api.startGameAnalysis({
      pgn: game.exportFullPgn(),
      gameId: activeGameId,
      mode: gameAnalysisMode
    });
    const data = await response.json();
    if (!response.ok || !data.ok || !data.jobId) {
      throw new Error(data.error ?? "شروع تحلیل بازی ناموفق بود.");
    }
    gameAnalysisProgress = {
      jobId: data.jobId,
      active: true,
      processed: 0,
      total,
      cancelled: false,
      done: false,
      saved: false,
      error: null,
      result: null
    };
    startGameAnalysisPolling();
    setWakeLock(true);
    renderAll();
  } catch (error) {
    showGameAnalysisMessage(error instanceof Error ? error.message : String(error), true);
  } finally {
    busyGameAnalysis = false;
    renderAll();
  }
}
async function stopGameAnalysis() {
  stopGameAnalysisPolling();
  gameAnalysisProgress = {
    ...gameAnalysisProgress,
    active: false,
    cancelled: true,
    done: false,
    saved: false,
    result: null
  };
  gameAnalysisResult = null;
  renderAll();
  setWakeLock(false);
  try {
    await api.stopGameAnalysis();
  } catch {}
}
async function loadCachedGameAnalysis(gameId) {
  const seq = ++cachedAnalysisSeq;
  const requestResult = (mode) => api.cachedGameAnalysis(gameId, mode).then(async (response) => ({
    response,
    data: await response.json()
  }));
  try {
    let attempt = await requestResult(gameAnalysisMode);
    if (attempt.response.status === 409 && attempt.data.code === "analysis_mismatch" && attempt.data.reason === "settings" && (attempt.data.storedMode === "fast" || attempt.data.storedMode === "deep") && attempt.data.storedMode !== gameAnalysisMode) {
      gameAnalysisMode = attempt.data.storedMode;
      gameAnalysisModeSelect.value = gameAnalysisMode;
      try {
        localStorage.setItem(GAME_ANALYSIS_MODE_KEY, gameAnalysisMode);
      } catch {}
      renderAll();
      attempt = await requestResult(gameAnalysisMode);
    }
    const response = attempt.response;
    const data = attempt.data;
    if (response.status === 404)
      return;
    if (seq !== cachedAnalysisSeq || activeGameId !== gameId)
      return;
    if (!response.ok || !data.ok || !data.result) {
      if (response.status === 409) {
        showGameAnalysisMessage(data.code === "analysis_mismatch" ? `${data.error ?? "تحلیل ذخیرهشده نامعتبر است."} فایل تحلیل حفظ شد.` : data.error ?? "تحلیل ذخیرهشده نامعتبر است.", true);
      }
      return;
    }
    gameAnalysisResult = data.result;
    gameAnalysisProgress = {
      ...EMPTY_GAME_ANALYSIS_PROGRESS,
      processed: data.result.moves.length,
      total: data.result.moves.length,
      done: true,
      saved: true,
      result: data.result
    };
    clearGameAnalysisMessage();
    renderAll();
  } catch {}
}
async function loadSavedGames() {
  try {
    const response = await api.listGames();
    if (!response.ok)
      throw new Error(await apiErrorMessage(response));
    const data = await response.json();
    savedGames = data.games ?? [];
    renderAll();
  } catch (error) {
    showSavedMessage(`خطا در بارگذاری بازیهای ذخیرهشده: ${error instanceof Error ? error.message : error}`, true);
  }
}
function applyPlayerColor(color, persist) {
  playerColor = normalizePlayerColor(color);
  if (activeGameId)
    savedBoardOrientation = playerColor;
  if (persist) {
    preferredPlayerColor = playerColor;
    try {
      localStorage.setItem(PLAYER_COLOR_KEY, playerColor);
    } catch {}
  }
  clearSelection();
  renderAll();
}
function openNewGameDialog() {
  const seconds = Math.round(preferredClockConfig.initialSeconds);
  if (CLOCK_PRESETS_SECONDS.includes(seconds)) {
    newGameTime.value = String(seconds);
  } else {
    newGameTime.value = "custom";
    newGameCustom.value = String(Math.max(1, Math.round(seconds / 60)));
  }
  newGameIncrement.value = String(preferredClockConfig.incrementSeconds);
  updateTimeControlUi();
  newGameModal.hidden = false;
}
function closeNewGameDialog() {
  newGameModal.hidden = true;
}
function startNewGameWithColor(color) {
  const config = selectedClockConfig();
  preferredClockConfig = config;
  persistClockConfig(config);
  closeNewGameDialog();
  applyPlayerColor(color, true);
  startNewGame(config);
}
function leaveReview() {
  if (!activeGameId && !reviewReturn)
    return;
  applySession(exitReview(currentSession()));
  savedBoardOrientation = null;
  if (reviewReturn) {
    const previous = reviewReturn;
    reviewReturn = null;
    game.importPgn(previous.pgn);
    playerColor = previous.color;
    clock = clockFromSaved(previous.savedClock);
    clockPausedByUser = previous.paused;
    clockWinner = previous.winner;
    saveWhite.value = previous.white;
    saveBlack.value = previous.black;
    saveResult.value = previous.result;
  } else {
    game.newGame();
  }
  resetGameAnalysis();
  clearSelection();
  exitPreview();
  renderAll();
  requestAnalysis();
}
function startNewGame(config = preferredClockConfig) {
  game.newGame();
  activeGameId = null;
  savedBoardOrientation = null;
  reviewReturn = null;
  currentSavedName = null;
  clockWinner = null;
  clockPausedByUser = false;
  clock = createClock(config, Date.now());
  resetGameAnalysis();
  clearSelection();
  exitPreview();
  renderAll();
  requestAnalysis();
}
async function openSavedGame(id) {
  if (playEnabled || playGame)
    await exitPlayMode();
  playEnabled = false;
  playGame = null;
  playGameId = null;
  settingPlayEnabled.checked = false;
  try {
    const response = await api.getGame(id);
    if (!response.ok)
      throw new Error(await apiErrorMessage(response));
    const data = await response.json();
    const record = data.game;
    currentSavedName = displayGameName(record.name, record.createdAt);
    if (!activeGameId && !playEnabled && game.getHistory().length > 0) {
      reviewReturn = {
        pgn: game.exportFullPgn(),
        color: playerColor,
        savedClock: clockToSaved(clock, Date.now()),
        paused: clockPausedByUser,
        winner: clockWinner,
        white: saveWhite.value,
        black: saveBlack.value,
        result: saveResult.value
      };
    }
    applySession(enterReview(currentSession(), record.id));
    game.importPgn(record.pgn);
    savedBoardOrientation = boardOrientationFromRecord(record);
    playerColor = savedBoardOrientation;
    clock = clockFromSaved(normalizeSavedClock(record.clock) ?? defaultSavedClock(preferredClockConfig));
    clockPausedByUser = true;
    clockWinner = clock.winner;
    if (clockWinner)
      saveResult.value = clockWinner === "w" ? "1-0" : "0-1";
    resetGameAnalysis();
    saveWhite.value = record.white;
    saveBlack.value = record.black;
    saveResult.value = ["*", "1-0", "0-1", "1/2-1/2"].includes(record.result) ? record.result : "*";
    clearSelection();
    exitPreview();
    renderAll();
    requestAnalysis();
    loadCachedGameAnalysis(record.id);
    showSavedMessage("بازی ذخیرهشده باز شد. میتوانید حرکات را بازبینی کنید.");
  } catch (error) {
    showSavedMessage(`خطا در بازکردن بازی: ${error instanceof Error ? error.message : error}`, true);
  }
}
async function resumeSavedGame(id) {
  if (playEnabled)
    await exitPlayMode();
  if (activeGameId)
    leaveReview();
  try {
    const response = await api.getGame(id);
    if (!response.ok)
      throw new Error(await apiErrorMessage(response));
    const data = await response.json();
    const record = data.game;
    currentSavedName = displayGameName(record.name, record.createdAt);
    const resumed = new ChessGame;
    resumed.importPgn(record.pgn);
    const state = resumed.snapshot();
    const finished = state.isGameOver || ["1-0", "0-1", "1/2-1/2"].includes(record.result);
    if (finished) {
      showSavedMessage("این بازی تمام شده است؛ قابل ادامه نیست. آنرا بازبینی کنید.", true);
      return;
    }
    if (record.playMode === "pvp" || record.playMode === "ai") {
      playMode = record.playMode;
    }
    if (record.playHumanColor === "w" || record.playHumanColor === "b") {
      playHumanColor = record.playHumanColor;
    }
    if (isPlayLevel(record.playPlayerLevel)) {
      playPlayerLevel = record.playPlayerLevel;
    }
    if (isPlayLevel(record.playOpponentLevel)) {
      playOpponentLevel = record.playOpponentLevel;
    }
    persistPlayLevel(PLAY_PLAYER_LEVEL_KEY, playPlayerLevel);
    persistPlayLevel(PLAY_OPPONENT_LEVEL_KEY, playOpponentLevel);
    saveWhite.value = record.white;
    saveBlack.value = record.black;
    saveResult.value = ["*", "1-0", "0-1", "1/2-1/2"].includes(record.result) ? record.result : "*";
    applySession(resumeGame(currentSession(), record.id));
    resetGameAnalysis();
    playResumeClock = normalizeSavedClock(record.clock);
    playResumeMoveCount = resumed.getHistory().length;
    savedBoardOrientation = null;
    activatePlayGame(resumed, record.id, boardOrientationFromRecord(record), resumeSavedClockForPlay(record.clock, state.turn, preferredClockConfig, Date.now()));
    showSavedMessage("بازی ذخیرهشده از آخرین position ادامه مییابد.");
  } catch (error) {
    showSavedMessage(`خطا در ادامهٔ بازی: ${error instanceof Error ? error.message : error}`, true);
  }
}
function openImportedPayload(payload) {
  game.importPgn(payload.pgn);
  activeGameId = null;
  savedBoardOrientation = null;
  reviewReturn = null;
  currentSavedName = null;
  playerColor = preferredPlayerColor;
  clockWinner = null;
  clock = createClockForSide(preferredClockConfig, game.snapshot().turn, Date.now());
  clockPausedByUser = payload.result !== "*" || game.snapshot().isGameOver;
  resetGameAnalysis();
  saveWhite.value = payload.white === "?" ? "" : payload.white;
  saveBlack.value = payload.black === "?" ? "" : payload.black;
  saveResult.value = ["*", "1-0", "0-1", "1/2-1/2"].includes(payload.result) ? payload.result : "*";
  clearSelection();
  exitPreview();
  renderAll();
  requestAnalysis();
}
async function saveCurrentGame() {
  if (busySave)
    return;
  const savingPlayGame = playEnabled && playGame !== null;
  const source = savingPlayGame ? playGame : game;
  if (source.getHistory().length === 0) {
    showSavedMessage("هیچ حرکتی برای ذخیره وجود ندارد.", true);
    return;
  }
  const requestTarget = saveRequest(currentSession());
  const updatingId = requestTarget.method === "PUT" ? saveTargetId(currentSession()) : null;
  const noRealPlayChange = savingPlayGame && updatingId !== null && playResumeClock !== null && source.getHistory().length === playResumeMoveCount;
  const savedClockValue = noRealPlayChange ? playResumeClock : clockToSaved(clock, Date.now());
  saveModal.hidden = true;
  busySave = true;
  el("btn-save-confirm").disabled = true;
  try {
    const response = await api.request(requestTarget.url, {
      method: requestTarget.method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        pgn: source.exportFullPgn(),
        moves: source.getHistory(),
        white: saveWhite.value.trim() || "سفید",
        black: saveBlack.value.trim() || "سیاه",
        result: saveResult.value,
        name: saveName.value,
        playerColor,
        boardOrientation: playerColor,
        clock: savedClockValue,
        ...savingPlayGame ? {
          playMode,
          playHumanColor,
          playPlayerLevel,
          playOpponentLevel
        } : {}
      })
    });
    const data = await response.json();
    if (!response.ok || !data.game) {
      showSavedMessage(data.error ?? "ذخیره بازی ناموفق بود.", true);
      return;
    }
    const hadCurrentAnalysis = gameAnalysisResult !== null;
    currentSavedName = displayGameName(data.game.name, data.game.createdAt);
    const session = currentSession();
    applySession(savingPlayGame ? resumeGame(session, data.game.id) : enterReview(session, data.game.id));
    if (savingPlayGame && !data.unchanged) {
      playResumeClock = savedClockValue;
      playResumeMoveCount = source.getHistory().length;
    }
    await loadSavedGames();
    if (data.unchanged) {
      showSavedMessage("تغییر جدیدی برای ذخیره وجود ندارد؛ رکورد قبلی دستنخورده ماند.");
    } else if (savingPlayGame) {
      showSavedMessage(updatingId ? "ادامهٔ بازی ذخیره و آخرین وضعیت بهروزرسانی شد." : "بازی حالت بازی ذخیره شد.");
    } else {
      showSavedMessage(hadCurrentAnalysis ? "بازی ذخیره شد. تحلیل بازی فعلی در حافظه بود؛ برای پیوند آن به بازی ذخیرهشده، بازی را باز کنید و دوباره تحلیل را آغاز کنید." : "بازی با موفقیت ذخیره شد.");
    }
  } catch (error) {
    showSavedMessage(`ذخیره بازی ناموفق بود: ${error instanceof Error ? error.message : error}`, true);
  } finally {
    busySave = false;
    el("btn-save-confirm").disabled = false;
  }
}
function requestDelete(id) {
  const item = savedGames.find((gameItem) => gameItem.id === id);
  if (!item)
    return;
  pendingDeleteId = id;
  confirmText.textContent = `بازی «${item.white} – ${item.black}» حذف شود؟ این عمل قابل بازگشت نیست.`;
  confirmModal.hidden = false;
}
async function confirmDelete() {
  if (!pendingDeleteId)
    return;
  const id = pendingDeleteId;
  pendingDeleteId = null;
  confirmModal.hidden = true;
  try {
    const response = await api.deleteGame(id);
    if (!response.ok)
      throw new Error(await apiErrorMessage(response));
    if (activeGameId === id) {
      activeGameId = null;
      resetGameAnalysis();
    }
    await loadSavedGames();
    showSavedMessage("بازی حذف شد.");
  } catch (error) {
    showSavedMessage(`خطا در حذف بازی: ${error instanceof Error ? error.message : error}`, true);
  }
}
async function exportGame(id) {
  try {
    const response = await api.exportPgn(id);
    if (!response.ok)
      throw new Error(await apiErrorMessage(response));
    const blob = new Blob([await response.text()], {
      type: "application/x-chess-pgn;charset=utf-8"
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `game-${id.slice(0, 8)}.pgn`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showSavedMessage("فایل PGN صادر شد.");
  } catch (error) {
    showSavedMessage(`خطا در صدور PGN: ${error instanceof Error ? error.message : error}`, true);
  }
}
async function importPgnFile() {
  const file = pgnFile.files?.[0];
  if (!file || busyImport)
    return;
  if (file.size > 2000000) {
    showSavedMessage("فایل PGN بیش از حد بزرگ است.", true);
    pgnFile.value = "";
    return;
  }
  busyImport = true;
  try {
    const pgn = await file.text();
    const response = await api.importPgn(pgn);
    const data = await response.json();
    if (!response.ok || !data.payload) {
      showSavedMessage(data.error ?? "وارد کردن PGN ناموفق بود.", true);
      return;
    }
    openImportedPayload(data.payload);
    showSavedMessage(`PGN معتبر بود و ${persianDigits(data.payload.moveCount)} حرکت وارد شد.`);
  } catch (error) {
    showSavedMessage(`وارد کردن PGN ناموفق بود: ${error instanceof Error ? error.message : error}`, true);
  } finally {
    busyImport = false;
    pgnFile.value = "";
  }
}
function renderPlayArrows() {
  if (!shouldShowPlayArrows({
    playEnabled,
    showArrows,
    turn: playGame?.snapshot().turn ?? "w",
    humanColor: playHumanColor,
    mode: playMode,
    autoApply: playAutoApply,
    hasArrows: playArrows.length > 0
  })) {
    return "";
  }
  const colors = ["#4ade80", "#facc15", "#60a5fa"];
  const offsets = [0, -12, 12];
  const defs = colors.map((color, i) => `<marker id="play-arrow-${i}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="${color}" opacity="0.95"/></marker>`).join("");
  const lines = playArrows.slice(0, 3).map((uci, i) => {
    if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci))
      return "";
    const from = squareCenter(uci.slice(0, 2), playerColor);
    const to = squareCenter(uci.slice(2, 4), playerColor);
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const length = Math.hypot(dx, dy) || 1;
    const offset = offsets[i] ?? 0;
    const ox = -dy / length * offset;
    const oy = dx / length * offset;
    return `<line x1="${from.x + ox}" y1="${from.y + oy}" x2="${to.x + ox}" y2="${to.y + oy}" stroke="${colors[i]}" stroke-width="12" stroke-linecap="round" opacity="0.9" marker-end="url(#play-arrow-${i})"/>`;
  }).join("");
  return `<svg class="arrows" viewBox="0 0 800 800" aria-hidden="true"><defs>${defs}</defs>${lines}</svg>`;
}
function playStatusText() {
  if (!playGame)
    return "";
  const turn = playGame.snapshot().turn;
  const level = playLevelForTurn();
  const label = level === "max" ? "حداکثر قدرت Stockfish" : `سطح هدف تقریبی ${persianDigits(level)}`;
  if (playBusy)
    return `در حال جستجو — ${focusColorLabel(turn)} · ${label}`;
  return `${focusColorLabel(turn)} · ${label}${playMessage ? ` — ${playMessage}` : ""}`;
}
function renderPlayAll() {
  if (!isPlayView())
    return;
  const snapshot = playGame.snapshot();
  syncClockActivity(snapshot);
  renderPlayers(snapshot);
  renderStatus(snapshot);
  renderBoard(snapshot, renderPlayArrows());
  renderMoveList(snapshot);
  renderToolbar(snapshot);
  applyBoardOrientation();
  renderTargetFocus();
  settingPlayEnabled.checked = true;
  updatePlayModeUi();
  settingPlayHumanColor.value = playHumanColor;
  settingPlayPlayerLevel.value = String(playPlayerLevel);
  settingPlayOpponentLevel.value = String(playOpponentLevel);
  playStatusEl.textContent = playStatusText();
  btnPlayStop.disabled = !playBusy;
  previewBar.hidden = true;
  reviewBar.hidden = true;
  document.body.classList.toggle("hide-analysis", !showAnalysis);
  document.body.classList.toggle("hide-history", !showHistory);
}
function stopPlayPolling() {
  if (playTimer !== null) {
    window.clearInterval(playTimer);
    playTimer = null;
  }
  playPolling = false;
}
async function startPlaySearch(autoApply) {
  if (!playEnabled || !playGame)
    return;
  const seq = ++playSeq;
  playBusy = true;
  playAutoApply = autoApply;
  playArrows = [];
  playMessage = "";
  renderPlayAll();
  try {
    const snapshot = playGame.snapshot();
    const response = await api.playStart({
      fen: snapshot.startFen,
      moves: playGame.getHistory().map((move) => move.uci),
      level: playLevelForTurn()
    });
    const data = await response.json();
    if (seq !== playSeq)
      return;
    if (!response.ok || !data.ok) {
      playBusy = false;
      playMessage = data.error ?? "شروع جستجوی بازی ناموفق بود.";
      renderPlayAll();
      return;
    }
    stopPlayPolling();
    playTimer = window.setInterval(() => {
      pollPlay(seq);
    }, 300);
  } catch (error) {
    if (seq !== playSeq)
      return;
    playBusy = false;
    playMessage = error instanceof Error ? error.message : String(error);
    renderPlayAll();
  }
}
async function pollPlay(seq) {
  if (playPolling)
    return;
  playPolling = true;
  try {
    const response = await api.playStatus();
    if (!response.ok)
      throw new Error(await apiErrorMessage(response));
    const data = await response.json();
    if (seq !== playSeq)
      return;
    const progress = data.progress;
    if (progress.active) {
      playMessage = `iteration ${persianDigits(progress.processed)}`;
      renderPlayAll();
      return;
    }
    if (!progress.done)
      return;
    stopPlayPolling();
    playBusy = false;
    const result = progress.result;
    if (!result || result.error) {
      playMessage = result?.error ?? progress.error ?? "جستجو نتیجهای نداد.";
      playArrows = [];
    } else {
      playArrows = !playAutoApply && (playMode === "pvp" || playGame?.snapshot().turn === playHumanColor) ? result.arrows : [];
      const warning = result.stable ? "" : result.safetyStopped ? " · توقف ایمنی دستگاه، نتیجه ناپایدار" : " · نتیجه ناپایدار";
      playMessage = `${warning}`;
      if (playAutoApply && result.chosen && playGame && !clockWinner) {
        const mover = playGame.snapshot().turn;
        const applied = playGame.playMove(result.chosen);
        if (applied.ok) {
          applyPlayClockForMove(mover);
          playArrows = [];
        } else {
          playMessage = "حرکت انتخابشده قانونی نبود و اجرا نشد.";
        }
      }
    }
    renderPlayAll();
    if (!result?.error && playAutoApply && playGame && !playGame.snapshot().isGameOver) {
      startPlaySearch(false);
    }
  } catch (error) {
    if (seq !== playSeq)
      return;
    stopPlayPolling();
    playBusy = false;
    playMessage = `خطا در جستجوی بازی: ${error instanceof Error ? error.message : error}`;
    renderPlayAll();
  } finally {
    playPolling = false;
  }
}
function playCommitMove(uci) {
  if (!playGame || clockWinner)
    return;
  const mover = playGame.snapshot().turn;
  const result = playGame.playMove(uci);
  clearSelection();
  exitPreview();
  if (result.ok) {
    applyPlayClockForMove(mover);
    playSeq++;
    stopPlayPolling();
    playBusy = false;
    playArrows = [];
    renderPlayAll();
    startPlaySearch(playMode === "ai");
  }
}
function activatePlayGame(source, gameId, orientationOverride, clockOverride) {
  playEnabled = true;
  playGame = source;
  playGameId = gameId;
  playArrows = [];
  playMessage = "";
  clockPausedBeforePlay = clockPausedByUser;
  clockWinner = null;
  clock = clockOverride ?? createClockForSide(preferredClockConfig, source.snapshot().turn, Date.now());
  clockPausedByUser = clockOverride ? !clockOverride.running || Boolean(clockOverride.winner) : source.snapshot().isGameOver;
  const orientation = orientationOverride ?? playHumanColor;
  applyPlayerColor(orientation, gameId === null);
  clearSelection();
  persistPlayEnabled(true);
  renderAll();
  startPlaySearch(playMode === "ai" && source.snapshot().turn !== playHumanColor);
}
async function enterPlayMode() {
  if (activeGameId)
    leaveReview();
  playResumeClock = null;
  playResumeMoveCount = 0;
  applySession(enterPlay(currentSession()));
  activatePlayGame(new ChessGame, null);
}
async function exitPlayMode() {
  playSeq++;
  stopPlayPolling();
  playBusy = false;
  try {
    await api.playExit();
  } catch {}
  applySession(exitPlay(currentSession()));
  playGame = null;
  playResumeClock = null;
  playResumeMoveCount = 0;
  playArrows = [];
  playMessage = "";
  clockPausedByUser = clockPausedBeforePlay;
  persistPlayEnabled(false);
  clearSelection();
  renderAll();
  requestAnalysis();
}
function commitMove(uci) {
  if (playEnabled && playGame) {
    playCommitMove(uci);
    return;
  }
  const mover = game.snapshot().turn;
  const result = game.playMove(uci);
  if (result.ok && !previewFen && !activeGameId && !clockWinner) {
    clock = applyMoveClock(clock, mover, Date.now());
    applyClockWinner();
  }
  clearSelection();
  exitPreview();
  renderAll();
  if (result.ok)
    requestAnalysis();
}
function handleSquareClick(square) {
  if (previewFen || clockWinner)
    return;
  if (activeGameId && !playEnabled) {
    showSavedMessage("در حالت بازبینی نمیتوان حرکت جدید زد. ابتدا به بازی جدید بازگردید.");
    return;
  }
  if (playEnabled) {
    if (!playGame)
      return;
    if (playMode === "ai" && playGame.snapshot().turn !== playHumanColor)
      return;
    if (playBusy && playAutoApply)
      return;
  }
  const activeGame = playEnabled && playGame ? playGame : game;
  const snapshot = activeGame.snapshot();
  if (snapshot.isGameOver)
    return;
  if (selected) {
    const exact = targets.find((move) => move.slice(0, 4) === `${selected}${square}`);
    if (exact) {
      const promotions = targets.filter((move) => move.slice(0, 4) === `${selected}${square}` && move.length === 5);
      if (promotions.length > 0) {
        promotionTarget = { from: selected, to: square };
        promotionModal.hidden = false;
        return;
      }
      commitMove(`${selected}${square}`);
      return;
    }
  }
  const piece = findPiece(activeGame.getBoard(), square);
  if (piece && piece.color === snapshot.turn) {
    selected = square;
    targets = activeGame.getLegalMoves(square);
  } else {
    clearSelection();
  }
  renderAll();
}
function showPreview(title, pv, baseFen) {
  if (pv.length === 0)
    return;
  previewTitle = title;
  previewPv = pv;
  try {
    const temp = new Chess(baseFen ?? game.getFen());
    for (const uci of pv)
      temp.move(uciToDescriptor(uci));
    previewFen = temp.fen();
    clearSelection();
    renderAll();
    requestAnalysis({
      positionCommand: `position fen ${previewFen}`,
      fen: previewFen
    });
  } catch {
    previewFen = null;
    previewPv = [];
    renderAll();
    requestAnalysis();
  }
}
boardEl.addEventListener("click", (event) => {
  const squareEl = event.target.closest("[data-square]");
  if (squareEl?.dataset.square)
    handleSquareClick(squareEl.dataset.square);
});
moveListEl.addEventListener("click", (event) => {
  const button = event.target.closest("[data-ply]");
  if (!button)
    return;
  const ply = Number(button.dataset.ply);
  exitPreview();
  clearSelection();
  game.goToPly(ply);
  renderAll();
  requestAnalysis();
});
analysisBody.addEventListener("click", (event) => {
  const button = event.target.closest("[data-pv]");
  if (!button?.dataset.pv)
    return;
  const pv = button.dataset.pv.split(" ").filter(Boolean);
  showPreview(button.querySelector(".pv")?.textContent ?? "خط پیشنهادی", pv);
});
gameAnalysisMoves.addEventListener("click", (event) => {
  const button = event.target.closest("[data-analysis-ply]");
  if (!button)
    return;
  const ply = Number(button.dataset.analysisPly);
  exitPreview();
  clearSelection();
  game.goToPly(ply);
  renderAll();
  requestAnalysis();
});
gameAnalysisCurrent.addEventListener("click", (event) => {
  const button = event.target.closest("[data-analysis-pv]");
  if (!button?.dataset.analysisPv)
    return;
  const pv = button.dataset.analysisPv.split(" ").filter(Boolean);
  showPreview("ادامه پیشنهادی موتور", pv, button.dataset.analysisFen);
});
gameAnalysisModeSelect.addEventListener("change", () => {
  gameAnalysisMode = gameAnalysisModeSelect.value === "deep" ? "deep" : "fast";
  try {
    localStorage.setItem(GAME_ANALYSIS_MODE_KEY, gameAnalysisMode);
  } catch {}
  resetGameAnalysis();
  renderAll();
});
gameAnalysisStart.addEventListener("click", () => {
  startGameAnalysis();
});
gameAnalysisStop.addEventListener("click", () => {
  stopGameAnalysis();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && gameAnalysisProgress.active && !wakeLockHeld) {
    stopGameAnalysis();
  }
});
el("btn-new").addEventListener("click", openNewGameDialog);
el("btn-review-new").addEventListener("click", leaveReview);
el("btn-new-game-cancel").addEventListener("click", closeNewGameDialog);
newGameModal.addEventListener("click", (event) => {
  const target = event.target;
  const choice = target.closest("[data-player-color]");
  if (choice?.dataset.playerColor) {
    startNewGameWithColor(normalizePlayerColor(choice.dataset.playerColor));
    return;
  }
  if (target === newGameModal)
    closeNewGameDialog();
});
function setMenuOpen(open) {
  appMenu.classList.toggle("open", open);
  btnMenu.setAttribute("aria-expanded", String(open));
  if (open) {
    appMenu.querySelectorAll("[data-menu-item]").forEach((button) => {
      const isPlay = button.dataset.menuItem === "play";
      button.setAttribute("aria-current", String(isPlay === playEnabled));
    });
  }
}
btnMenu.addEventListener("click", (event) => {
  event.stopPropagation();
  setMenuOpen(!appMenu.classList.contains("open"));
});
appMenu.querySelectorAll("[data-menu-item]").forEach((button) => {
  button.addEventListener("click", () => {
    const item = button.dataset.menuItem;
    if (item === "analysis") {
      if (playEnabled)
        exitPlayMode();
      else if (activeGameId)
        leaveReview();
    } else if (item === "play") {
      if (activeGameId)
        leaveReview();
      if (!playEnabled)
        enterPlayMode();
    } else if (item === "settings") {
      el("settings-panel").scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
    }
    setMenuOpen(false);
  });
});
document.addEventListener("click", (event) => {
  if (!appMenu.classList.contains("open"))
    return;
  if (!event.target.closest(".topbar"))
    setMenuOpen(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape")
    setMenuOpen(false);
});
settingPlayerColor.addEventListener("change", () => {
  applyPlayerColor(normalizePlayerColor(settingPlayerColor.value), true);
});
updatePlayModeUi();
settingPlayMode.addEventListener("change", () => {
  playMode = settingPlayMode.value === "pvp" ? "pvp" : "ai";
  try {
    localStorage.setItem(PLAY_MODE_KEY, playMode);
  } catch {}
  updatePlayModeUi();
  playArrows = [];
  if (playEnabled && playGame) {
    renderPlayAll();
    startPlaySearch(playMode === "ai" && playGame.snapshot().turn !== playHumanColor);
  }
});
settingPlayHumanColor.value = playHumanColor;
settingPlayHumanColor.addEventListener("change", () => {
  playHumanColor = settingPlayHumanColor.value === "b" ? "b" : "w";
  try {
    localStorage.setItem(PLAY_HUMAN_COLOR_KEY, playHumanColor);
  } catch {}
  applyPlayerColor(playHumanColor, true);
  playArrows = [];
  if (playEnabled && playGame) {
    renderPlayAll();
    startPlaySearch(playMode === "ai" && playGame.snapshot().turn !== playHumanColor);
  }
});
fillPlayLevelSelect(settingPlayPlayerLevel, playPlayerLevel);
fillPlayLevelSelect(settingPlayOpponentLevel, playOpponentLevel);
settingPlayEnabled.addEventListener("change", () => {
  if (settingPlayEnabled.checked === playEnabled)
    return;
  if (settingPlayEnabled.checked) {
    if (activeGameId)
      leaveReview();
    enterPlayMode();
  } else {
    exitPlayMode();
  }
});
settingPlayPlayerLevel.addEventListener("change", () => {
  const value = settingPlayPlayerLevel.value;
  playPlayerLevel = value === "max" ? "max" : Number(value);
  persistPlayLevel(PLAY_PLAYER_LEVEL_KEY, playPlayerLevel);
  playArrows = [];
  if (playEnabled) {
    renderPlayAll();
    startPlaySearch(false);
  }
});
settingPlayOpponentLevel.addEventListener("change", () => {
  const value = settingPlayOpponentLevel.value;
  playOpponentLevel = value === "max" ? "max" : Number(value);
  persistPlayLevel(PLAY_OPPONENT_LEVEL_KEY, playOpponentLevel);
  playArrows = [];
  if (playEnabled) {
    renderPlayAll();
    startPlaySearch(false);
  }
});
btnPlayStop.addEventListener("click", () => {
  api.playStop().then(() => {
    playSeq++;
    stopPlayPolling();
    playBusy = false;
    playMessage = "جستجو توسط کاربر متوقف شد.";
    if (playEnabled)
      renderPlayAll();
  }).catch(() => {
    return;
  });
});
settingBoardSkin.addEventListener("change", () => {
  const value = settingBoardSkin.value;
  boardSkin = BOARD_SKINS.includes(value) ? value : "classic";
  try {
    localStorage.setItem(BOARD_SKIN_KEY, boardSkin);
  } catch {}
  applyBoardSkin();
  renderAll();
});
settingTargetColor.addEventListener("change", () => {
  const color = settingTargetColor.value === "b" ? "b" : "w";
  targetColor = color;
  persistTargetColor(color);
  renderAll();
});
newGameTime.addEventListener("change", updateTimeControlUi);
newGameCustom.addEventListener("input", updateTimeControlUi);
newGameIncrement.addEventListener("input", updateTimeControlUi);
btnClock.addEventListener("click", () => {
  if (activeGameId || previewFen || clockWinner)
    return;
  const snapshot = game.snapshot();
  if (snapshot.isGameOver || snapshot.cursor !== snapshot.moves.length)
    return;
  clockPausedByUser = !clockPausedByUser;
  clock = clockPausedByUser ? pauseClock(clock, Date.now()) : resumeClock(clock, Date.now());
  applyClockWinner();
  renderAll();
});
settingWakeLock.addEventListener("change", () => {
  wakeLockEnabled = settingWakeLock.checked;
  persistWakeLockEnabled(wakeLockEnabled);
  if (!wakeLockEnabled)
    setWakeLock(false);
  renderWakeLockStatus(null);
});
el("btn-start").addEventListener("click", () => reviewNavigate("first"));
el("btn-prev").addEventListener("click", () => reviewNavigate("prev"));
el("btn-next").addEventListener("click", () => reviewNavigate("next"));
el("btn-current").addEventListener("click", () => reviewNavigate("last"));
reviewFirst.addEventListener("click", () => reviewNavigate("first"));
reviewPrev.addEventListener("click", () => reviewNavigate("prev"));
reviewNext.addEventListener("click", () => reviewNavigate("next"));
reviewLast.addEventListener("click", () => reviewNavigate("last"));
el("btn-arrows").addEventListener("click", () => {
  showArrows = !showArrows;
  renderAll();
});
el("btn-analysis").addEventListener("click", () => {
  showAnalysis = !showAnalysis;
  renderAll();
});
el("btn-history").addEventListener("click", () => {
  showHistory = !showHistory;
  renderAll();
});
el("btn-exit-preview").addEventListener("click", () => {
  exitPreview();
  renderAll();
  requestAnalysis();
});
promotionModal.querySelectorAll("[data-promo]").forEach((button) => {
  button.addEventListener("click", () => {
    if (!promotionTarget)
      return;
    const uci = `${promotionTarget.from}${promotionTarget.to}${button.dataset.promo}`;
    promotionModal.hidden = true;
    promotionTarget = null;
    commitMove(uci);
  });
});
promotionModal.addEventListener("click", (event) => {
  if (event.target === promotionModal) {
    promotionModal.hidden = true;
    promotionTarget = null;
  }
});
function initDiagnostics() {
  let query = "";
  try {
    query = new URLSearchParams(window.location.search).toString();
  } catch {}
  if (!query.includes("diag"))
    return;
  const panel = document.createElement("div");
  panel.id = "diag-panel";
  Object.assign(panel.style, {
    position: "fixed",
    bottom: "6px",
    left: "6px",
    right: "6px",
    zIndex: "9999",
    maxHeight: "46vh",
    overflow: "auto",
    background: "rgba(0,0,0,.92)",
    color: "#7fef9f",
    padding: "8px",
    font: "10px/1.35 monospace",
    whiteSpace: "pre-wrap",
    direction: "ltr",
    border: "1px solid #3f6",
    borderRadius: "6px"
  });
  document.body.appendChild(panel);
  const refresh = () => {
    const snapshot = game.snapshot();
    const buttons = ["btn-start", "btn-prev", "btn-next", "btn-current"].map((id) => {
      const node = el(id);
      let style = {};
      try {
        const computed = window.getComputedStyle(node);
        const rect = node.getBoundingClientRect();
        const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
        style = {
          pointerEvents: computed.pointerEvents,
          visibility: computed.visibility,
          opacity: computed.opacity,
          rect: `${Math.round(rect.width)}x${Math.round(rect.height)}`,
          hit: hit ? `${hit.tagName}#${hit.id || "-"}` : "none"
        };
      } catch {}
      return {
        id,
        disabled: node.disabled,
        hidden: node.hidden,
        ariaDisabled: node.getAttribute("aria-disabled"),
        ...style
      };
    });
    panel.textContent = JSON.stringify({
      playEnabled,
      playGame: Boolean(playGame),
      activeGameId,
      inPreview: Boolean(previewFen),
      locked: isPlayView(),
      cursor: snapshot.cursor,
      moveCount: snapshot.moves.length,
      playerColor,
      savedBoardOrientation,
      flipped: boardColumn.classList.contains("flipped"),
      nav: buttons
    }, null, 1);
  };
  refresh();
  window.setInterval(refresh, 500);
}
function openSaveModal() {
  saveName.value = currentSavedName ?? "";
  saveModal.hidden = false;
}
function openRenameModal(id) {
  const item = savedGames.find((candidate) => candidate.id === id);
  if (!item)
    return;
  pendingRenameId = id;
  renameInput.value = displayGameName(item.name, item.createdAt);
  renameModal.hidden = false;
}
async function confirmRename() {
  const id = pendingRenameId;
  if (!id)
    return;
  pendingRenameId = null;
  renameModal.hidden = true;
  try {
    const response = await api.renameGame(id, renameInput.value);
    const data = await response.json();
    if (!response.ok || !data.ok || !data.game) {
      throw new Error(data.error ?? "تغییر نام بازی ناموفق بود.");
    }
    if (activeGameId === id || playGameId === id) {
      currentSavedName = displayGameName(data.game.name, data.game.createdAt);
    }
    await loadSavedGames();
    showSavedMessage("نام بازی بهروزرسانی شد.");
  } catch (error) {
    showSavedMessage(`تغییر نام بازی ناموفق بود: ${error instanceof Error ? error.message : error}`, true);
  }
}
el("btn-save-game").addEventListener("click", openSaveModal);
btnSaveBoard.addEventListener("click", openSaveModal);
el("btn-save-cancel").addEventListener("click", () => {
  saveModal.hidden = true;
});
el("btn-save-confirm").addEventListener("click", () => {
  saveCurrentGame();
});
btnRenameConfirm.addEventListener("click", () => {
  confirmRename();
});
btnRenameCancel.addEventListener("click", () => {
  pendingRenameId = null;
  renameModal.hidden = true;
});
renameModal.addEventListener("click", (event) => {
  if (event.target === renameModal) {
    pendingRenameId = null;
    renameModal.hidden = true;
  }
});
saveModal.addEventListener("click", (event) => {
  if (event.target === saveModal)
    saveModal.hidden = true;
});
savedList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action]");
  const id = button?.dataset.id;
  if (!button || !id)
    return;
  if (button.dataset.action === "open")
    openSavedGame(id);
  else if (button.dataset.action === "resume")
    resumeSavedGame(id);
  else if (button.dataset.action === "rename")
    openRenameModal(id);
  else if (button.dataset.action === "export")
    exportGame(id);
  else if (button.dataset.action === "delete")
    requestDelete(id);
});
pgnFile.addEventListener("change", () => {
  importPgnFile();
});
el("btn-confirm-no").addEventListener("click", () => {
  confirmModal.hidden = true;
  pendingDeleteId = null;
});
el("btn-confirm-yes").addEventListener("click", () => {
  confirmDelete();
});
confirmModal.addEventListener("click", (event) => {
  if (event.target === confirmModal) {
    confirmModal.hidden = true;
    pendingDeleteId = null;
  }
});
updateTimeControlUi();
applyBoardSkin();
gameAnalysisModeSelect.value = gameAnalysisMode;
renderAll();
initDiagnostics();
startClockTicker();
loadSavedGames();
checkEngineStatus();
refreshWakeLockStatus();
requestAnalysis();
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  });
}
