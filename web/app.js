"use strict";
(() => {
  var __defProp = Object.defineProperty;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

  // node_modules/chess.js/dist/esm/chess.js
  function rootNode(comment) {
    return comment !== null ? { comment, variations: [] } : { variations: [] };
  }
  function node(move, suffix, nag, comment, variations) {
    const node2 = { move, variations };
    if (suffix) {
      node2.suffix = suffix;
    }
    if (nag) {
      node2.nag = nag;
    }
    if (comment !== null) {
      node2.comment = comment;
    }
    return node2;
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
  function pgn(headers, game2) {
    var _a;
    if (game2.marker && game2.marker.comment) {
      let node2 = game2.root;
      while (true) {
        const next = node2.variations[0];
        if (!next) {
          node2.comment = game2.marker.comment;
          break;
        }
        node2 = next;
      }
    }
    return {
      headers,
      root: game2.root,
      result: (_a = game2.marker && game2.marker.result) != null ? _a : void 0
    };
  }
  function peg$subclass(child, parent) {
    function C2() {
      this.constructor = child;
    }
    C2.prototype = parent.prototype;
    child.prototype = new C2();
  }
  function peg$SyntaxError(message2, expected, found, location) {
    var self = Error.call(this, message2);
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
      var k2;
      for (k2 = 0; k2 < sources.length; k2++) {
        if (sources[k2].source === this.location.source) {
          src = sources[k2].text.split(/\r\n|\n|\r/g);
          break;
        }
      }
      var s2 = this.location.start;
      var offset_s = this.location.source && typeof this.location.source.offset === "function" ? this.location.source.offset(s2) : s2;
      var loc = this.location.source + ":" + offset_s.line + ":" + offset_s.column;
      if (src) {
        var e2 = this.location.end;
        var filler = peg$padEnd("", offset_s.line.toString().length, " ");
        var line = src[s2.line - 1];
        var last = s2.line === e2.line ? e2.column : line.length + 1;
        var hatLen = last - s2.column || 1;
        str += "\n --> " + loc + "\n" + filler + " |\n" + offset_s.line + " | " + line + "\n" + filler + " | " + peg$padEnd("", s2.column - 1, " ") + peg$padEnd("", hatLen, "^");
      } else {
        str += "\n at " + loc;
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
    function literalEscape(s2) {
      return s2.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\0/g, "\\0").replace(/\t/g, "\\t").replace(/\n/g, "\\n").replace(/\r/g, "\\r").replace(/[\x00-\x0F]/g, function(ch) {
        return "\\x0" + hex(ch);
      }).replace(/[\x10-\x1F\x7F-\x9F]/g, function(ch) {
        return "\\x" + hex(ch);
      });
    }
    function classEscape(s2) {
      return s2.replace(/\\/g, "\\\\").replace(/\]/g, "\\]").replace(/\^/g, "\\^").replace(/-/g, "\\-").replace(/\0/g, "\\0").replace(/\t/g, "\\t").replace(/\n/g, "\\n").replace(/\r/g, "\\r").replace(/[\x00-\x0F]/g, function(ch) {
        return "\\x0" + hex(ch);
      }).replace(/[\x10-\x1F\x7F-\x9F]/g, function(ch) {
        return "\\x" + hex(ch);
      });
    }
    function describeExpectation(expectation) {
      return DESCRIBE_EXPECTATION_FNS[expectation.type](expectation);
    }
    function describeExpected(expected2) {
      var descriptions = expected2.map(describeExpectation);
      var i2, j2;
      descriptions.sort();
      if (descriptions.length > 0) {
        for (i2 = 1, j2 = 1; i2 < descriptions.length; i2++) {
          if (descriptions[i2 - 1] !== descriptions[i2]) {
            descriptions[j2] = descriptions[i2];
            j2++;
          }
        }
        descriptions.length = j2;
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
    function describeFound(found2) {
      return found2 ? '"' + literalEscape(found2) + '"' : "end of input";
    }
    return "Expected " + describeExpected(expected) + " but " + describeFound(found) + " found.";
  };
  function peg$parse(input, options) {
    options = options !== void 0 ? options : {};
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
    var peg$e29 = peg$classExpectation(["\r", "\n"], true, false);
    var peg$e30 = peg$otherExpectation("variation");
    var peg$e31 = peg$literalExpectation("(", false);
    var peg$e32 = peg$literalExpectation(")", false);
    var peg$e33 = peg$otherExpectation("game termination marker");
    var peg$e34 = peg$literalExpectation("1-0", false);
    var peg$e35 = peg$literalExpectation("0-1", false);
    var peg$e36 = peg$literalExpectation("1/2-1/2", false);
    var peg$e37 = peg$literalExpectation("*", false);
    var peg$e38 = peg$otherExpectation("whitespace");
    var peg$e39 = peg$classExpectation([" ", "	", "\r", "\n"], false, false);
    var peg$f0 = function(headers, game2) {
      return pgn(headers, game2);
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
        throw new Error("Can't start parsing from rule \"" + options.startRule + '".');
      }
      peg$startRuleFunction = peg$startRuleFunctions[options.startRule];
    }
    function peg$literalExpectation(text2, ignoreCase) {
      return { type: "literal", text: text2, ignoreCase };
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
      var p2;
      if (details) {
        return details;
      } else {
        if (pos >= peg$posDetailsCache.length) {
          p2 = peg$posDetailsCache.length - 1;
        } else {
          p2 = pos;
          while (!peg$posDetailsCache[--p2]) {
          }
        }
        details = peg$posDetailsCache[p2];
        details = {
          line: details.line,
          column: details.column
        };
        while (p2 < pos) {
          if (input.charCodeAt(p2) === 10) {
            details.line++;
            details.column = 1;
          } else {
            details.column++;
          }
          p2++;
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
      return new peg$SyntaxError(
        peg$SyntaxError.buildMessage(expected, found),
        expected,
        found,
        location
      );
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
      return (
        /** @type {any} */
        {
          peg$result,
          peg$currPos,
          peg$FAILED,
          peg$maxFailExpected,
          peg$maxFailPos
        }
      );
    }
    if (peg$result !== peg$FAILED && peg$currPos === input.length) {
      return peg$result;
    } else {
      if (peg$result !== peg$FAILED && peg$currPos < input.length) {
        peg$fail(peg$endExpectation());
      }
      throw peg$buildStructuredError(
        peg$maxFailExpected,
        peg$maxFailPos < input.length ? input.charAt(peg$maxFailPos) : null,
        peg$maxFailPos < input.length ? peg$computeLocation(peg$maxFailPos, peg$maxFailPos + 1) : peg$computeLocation(peg$maxFailPos, peg$maxFailPos)
      );
    }
  }
  var MASK64 = /* @__PURE__ */ BigInt("0xffffffffffffffff");
  function rotl(x2, k2) {
    return (x2 << k2 | x2 >> /* @__PURE__ */ BigInt("64") - k2) & /* @__PURE__ */ BigInt("0xffffffffffffffff");
  }
  function wrappingMul(x2, y2) {
    return x2 * y2 & MASK64;
  }
  function xoroshiro128(state) {
    return function() {
      let s0 = BigInt(state & MASK64);
      let s1 = BigInt(state >> /* @__PURE__ */ BigInt("64") & MASK64);
      const result = wrappingMul(rotl(wrappingMul(s0, /* @__PURE__ */ BigInt("5")), /* @__PURE__ */ BigInt("7")), /* @__PURE__ */ BigInt("9"));
      s1 ^= s0;
      s0 = (rotl(s0, /* @__PURE__ */ BigInt("24")) ^ s1 ^ s1 << /* @__PURE__ */ BigInt("16")) & MASK64;
      s1 = rotl(s1, /* @__PURE__ */ BigInt("37"));
      state = s1 << /* @__PURE__ */ BigInt("64") | s0;
      return result;
    };
  }
  var rand = xoroshiro128(/* @__PURE__ */ BigInt("0xa187eb39cdcaed8f31c4b365b102e01e"));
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
  var Move = class {
    constructor(chess, internal) {
      __publicField(this, "color");
      __publicField(this, "from");
      __publicField(this, "to");
      __publicField(this, "piece");
      __publicField(this, "captured");
      __publicField(this, "promotion");
      /**
       * @deprecated This field is deprecated and will be removed in version 2.0.0.
       * Please use move descriptor functions instead: `isCapture`, `isPromotion`,
       * `isEnPassant`, `isKingsideCastle`, `isQueensideCastle`, `isCastle`, and
       * `isBigPawn`
       */
      __publicField(this, "flags");
      __publicField(this, "san");
      __publicField(this, "lan");
      __publicField(this, "before");
      __publicField(this, "after");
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
  };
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
  function isDigit(c2) {
    return "0123456789".indexOf(c2) !== -1;
  }
  function algebraic(square) {
    const f3 = file(square);
    const r2 = rank(square);
    return "abcdefgh".substring(f3, f3 + 1) + "87654321".substring(r2, r2 + 1);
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
    for (let i2 = 0; i2 < rows.length; i2++) {
      let sumFields = 0;
      let previousWasNumber = false;
      for (let k2 = 0; k2 < rows[i2].length; k2++) {
        if (isDigit(rows[i2][k2])) {
          if (previousWasNumber) {
            return {
              ok: false,
              error: "Invalid FEN: piece data is invalid (consecutive number)"
            };
          }
          sumFields += parseInt(rows[i2][k2], 10);
          previousWasNumber = true;
        } else {
          if (!/^[prnbqkPRNBQK]$/.test(rows[i2][k2])) {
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
        return { ok: false, error: "Invalid FEN: missing ".concat(color, " king") };
      }
      if ((tokens[0].match(regex) || []).length > 1) {
        return { ok: false, error: "Invalid FEN: too many ".concat(color, " kings") };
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
    for (let i2 = 0, len = moves.length; i2 < len; i2++) {
      const ambigFrom = moves[i2].from;
      const ambigTo = moves[i2].to;
      const ambigPiece = moves[i2].piece;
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
  function addMove(moves, color, from, to, piece, captured = void 0, flags = BITS.NORMAL) {
    const r2 = rank(to);
    if (piece === PAWN && (r2 === RANK_1 || r2 === RANK_8)) {
      for (let i2 = 0; i2 < PROMOTIONS.length; i2++) {
        const promotion = PROMOTIONS[i2];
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
        return void 0;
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
  var Chess = class {
    constructor(fen = DEFAULT_POSITION, { skipValidation = false } = {}) {
      __publicField(this, "_board", new Array(128));
      __publicField(this, "_turn", WHITE);
      __publicField(this, "_header", {});
      __publicField(this, "_kings", { w: EMPTY, b: EMPTY });
      __publicField(this, "_epSquare", -1);
      __publicField(this, "_halfMoves", 0);
      __publicField(this, "_moveNumber", 0);
      __publicField(this, "_history", []);
      __publicField(this, "_comments", {});
      __publicField(this, "_castling", { w: 0, b: 0 });
      __publicField(this, "_hash", /* @__PURE__ */ BigInt("0"));
      // tracks number of times a position has been seen for repetition checking
      __publicField(this, "_positionCount", /* @__PURE__ */ new Map());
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
      this._positionCount = /* @__PURE__ */ new Map();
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
      for (let i2 = 0; i2 < position.length; i2++) {
        const piece = position.charAt(i2);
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
      var _a, _b;
      let empty = 0;
      let fen = "";
      for (let i2 = Ox88.a8; i2 <= Ox88.h1; i2++) {
        if (this._board[i2]) {
          if (empty > 0) {
            fen += empty;
            empty = 0;
          }
          const { color, type: piece } = this._board[i2];
          fen += color === WHITE ? piece.toUpperCase() : piece.toLowerCase();
        } else {
          empty++;
        }
        if (i2 + 1 & 136) {
          if (empty > 0) {
            fen += empty;
          }
          if (i2 !== Ox88.h1) {
            fen += "/";
          }
          empty = 0;
          i2 += 8;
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
            if (((_a = this._board[square]) == null ? void 0 : _a.color) === color && ((_b = this._board[square]) == null ? void 0 : _b.type) === PAWN) {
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
    _pieceKey(i2) {
      if (!this._board[i2]) {
        return /* @__PURE__ */ BigInt("0");
      }
      const { color, type } = this._board[i2];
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
      return PIECE_KEYS[colorIndex][typeIndex][i2];
    }
    _epKey() {
      return this._epSquare === EMPTY ? /* @__PURE__ */ BigInt("0") : EP_KEYS[this._epSquare & 7];
    }
    _castlingKey() {
      const index = this._castling.w >> 5 | this._castling.b >> 3;
      return CASTLING_KEYS[index];
    }
    _computeHash() {
      let hash = /* @__PURE__ */ BigInt("0");
      for (let i2 = Ox88.a8; i2 <= Ox88.h1; i2++) {
        if (i2 & 136) {
          i2 += 7;
          continue;
        }
        if (this._board[i2]) {
          hash ^= this._pieceKey(i2);
        }
      }
      hash ^= this._epKey();
      hash ^= this._castlingKey();
      if (this._turn === "b") {
        hash ^= SIDE_KEY;
      }
      return hash;
    }
    /*
     * Called when the initial board setup is changed with put() or remove().
     * modifies the SetUp and FEN properties of the header object. If the FEN
     * is equal to the default position, the SetUp and FEN are deleted the setup
     * is only updated if history.length is zero, ie moves haven't been made.
     */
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
      var _a;
      const squares = [];
      for (let i2 = Ox88.a8; i2 <= Ox88.h1; i2++) {
        if (i2 & 136) {
          i2 += 7;
          continue;
        }
        if (!this._board[i2] || ((_a = this._board[i2]) == null ? void 0 : _a.color) !== piece.color) {
          continue;
        }
        if (this._board[i2].color === piece.color && this._board[i2].type === piece.type) {
          squares.push(algebraic(i2));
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
      var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l;
      this._hash ^= this._castlingKey();
      const whiteKingInPlace = ((_a = this._board[Ox88.e1]) == null ? void 0 : _a.type) === KING && ((_b = this._board[Ox88.e1]) == null ? void 0 : _b.color) === WHITE;
      const blackKingInPlace = ((_c = this._board[Ox88.e8]) == null ? void 0 : _c.type) === KING && ((_d = this._board[Ox88.e8]) == null ? void 0 : _d.color) === BLACK;
      if (!whiteKingInPlace || ((_e = this._board[Ox88.a1]) == null ? void 0 : _e.type) !== ROOK || ((_f = this._board[Ox88.a1]) == null ? void 0 : _f.color) !== WHITE) {
        this._castling.w &= -65;
      }
      if (!whiteKingInPlace || ((_g = this._board[Ox88.h1]) == null ? void 0 : _g.type) !== ROOK || ((_h = this._board[Ox88.h1]) == null ? void 0 : _h.color) !== WHITE) {
        this._castling.w &= -33;
      }
      if (!blackKingInPlace || ((_i = this._board[Ox88.a8]) == null ? void 0 : _i.type) !== ROOK || ((_j = this._board[Ox88.a8]) == null ? void 0 : _j.color) !== BLACK) {
        this._castling.b &= -65;
      }
      if (!blackKingInPlace || ((_k = this._board[Ox88.h8]) == null ? void 0 : _k.type) !== ROOK || ((_l = this._board[Ox88.h8]) == null ? void 0 : _l.color) !== BLACK) {
        this._castling.b &= -33;
      }
      this._hash ^= this._castlingKey();
    }
    _updateEnPassantSquare() {
      var _a, _b;
      if (this._epSquare === EMPTY) {
        return;
      }
      const startSquare = this._epSquare + (this._turn === WHITE ? -16 : 16);
      const currentSquare = this._epSquare + (this._turn === WHITE ? 16 : -16);
      const attackers = [currentSquare + 1, currentSquare - 1];
      if (this._board[startSquare] !== null || this._board[this._epSquare] !== null || ((_a = this._board[currentSquare]) == null ? void 0 : _a.color) !== swapColor(this._turn) || ((_b = this._board[currentSquare]) == null ? void 0 : _b.type) !== PAWN) {
        this._hash ^= this._epKey();
        this._epSquare = EMPTY;
        return;
      }
      const canCapture = (square) => {
        var _a2, _b2;
        return !(square & 136) && ((_a2 = this._board[square]) == null ? void 0 : _a2.color) === this._turn && ((_b2 = this._board[square]) == null ? void 0 : _b2.type) === PAWN;
      };
      if (!attackers.some(canCapture)) {
        this._hash ^= this._epKey();
        this._epSquare = EMPTY;
      }
    }
    _attacked(color, square, verbose) {
      const attackers = [];
      for (let i2 = Ox88.a8; i2 <= Ox88.h1; i2++) {
        if (i2 & 136) {
          i2 += 7;
          continue;
        }
        if (this._board[i2] === void 0 || this._board[i2].color !== color) {
          continue;
        }
        const piece = this._board[i2];
        const difference = i2 - square;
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
                attackers.push(algebraic(i2));
              }
            }
            continue;
          }
          if (piece.type === "n" || piece.type === "k") {
            if (!verbose) {
              return true;
            } else {
              attackers.push(algebraic(i2));
              continue;
            }
          }
          const offset = RAYS[index];
          let j2 = i2 + offset;
          let blocked = false;
          while (j2 !== square) {
            if (this._board[j2] != null) {
              blocked = true;
              break;
            }
            j2 += offset;
          }
          if (!blocked) {
            if (!verbose) {
              return true;
            } else {
              attackers.push(algebraic(i2));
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
      for (let i2 = Ox88.a8; i2 <= Ox88.h1; i2++) {
        squareColor = (squareColor + 1) % 2;
        if (i2 & 136) {
          i2 += 7;
          continue;
        }
        const piece = this._board[i2];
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
      } else if (
        // k vs. kn .... or .... k vs. kb
        numPieces === 3 && (pieces[BISHOP] === 1 || pieces[KNIGHT] === 1)
      ) {
        return true;
      } else if (numPieces === pieces[BISHOP] + 2) {
        let sum = 0;
        const len = bishops.length;
        for (let i2 = 0; i2 < len; i2++) {
          sum += bishops[i2];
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
    moves({ verbose = false, square = void 0, piece = void 0 } = {}) {
      const moves = this._moves({ square, piece });
      if (verbose) {
        return moves.map((move) => new Move(this, move));
      } else {
        return moves.map((move) => this._moveToSan(move, moves));
      }
    }
    _moves({ legal = true, piece = void 0, square = void 0 } = {}) {
      var _a;
      const forSquare = square ? square.toLowerCase() : void 0;
      const forPiece = piece == null ? void 0 : piece.toLowerCase();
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
      for (let from = firstSquare; from <= lastSquare; from++) {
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
              addMove(moves, us, from, to, PAWN, void 0, BITS.BIG_PAWN);
            }
          }
          for (let j2 = 2; j2 < 4; j2++) {
            to = from + PAWN_OFFSETS[us][j2];
            if (to & 136)
              continue;
            if (((_a = this._board[to]) == null ? void 0 : _a.color) === them) {
              addMove(moves, us, from, to, PAWN, this._board[to].type, BITS.CAPTURE);
            } else if (to === this._epSquare) {
              addMove(moves, us, from, to, PAWN, PAWN, BITS.EP_CAPTURE);
            }
          }
        } else {
          if (forPiece && forPiece !== type)
            continue;
          for (let j2 = 0, len = PIECE_OFFSETS[type].length; j2 < len; j2++) {
            const offset = PIECE_OFFSETS[type][j2];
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
      if (forPiece === void 0 || forPiece === KING) {
        if (!singleSquare || lastSquare === this._kings[us]) {
          if (this._castling[us] & BITS.KSIDE_CASTLE) {
            const castlingFrom = this._kings[us];
            const castlingTo = castlingFrom + 2;
            if (!this._board[castlingFrom + 1] && !this._board[castlingTo] && !this._attacked(them, this._kings[us]) && !this._attacked(them, castlingFrom + 1) && !this._attacked(them, castlingTo)) {
              addMove(moves, us, this._kings[us], castlingTo, KING, void 0, BITS.KSIDE_CASTLE);
            }
          }
          if (this._castling[us] & BITS.QSIDE_CASTLE) {
            const castlingFrom = this._kings[us];
            const castlingTo = castlingFrom - 2;
            if (!this._board[castlingFrom - 1] && !this._board[castlingFrom - 2] && !this._board[castlingFrom - 3] && !this._attacked(them, this._kings[us]) && !this._attacked(them, castlingFrom - 1) && !this._attacked(them, castlingTo)) {
              addMove(moves, us, this._kings[us], castlingTo, KING, void 0, BITS.QSIDE_CASTLE);
            }
          }
        }
      }
      if (!legal || this._kings[us] === -1) {
        return moves;
      }
      const legalMoves = [];
      for (let i2 = 0, len = moves.length; i2 < len; i2++) {
        this._makeMove(moves[i2]);
        if (!this._isKingAttacked(us)) {
          legalMoves.push(moves[i2]);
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
        for (let i2 = 0, len = moves.length; i2 < len; i2++) {
          if (move.from === algebraic(moves[i2].from) && move.to === algebraic(moves[i2].to) && (!("promotion" in moves[i2]) || move.promotion === moves[i2].promotion)) {
            moveObj = moves[i2];
            break;
          }
        }
      }
      if (!moveObj) {
        if (typeof move === "string") {
          throw new Error("Invalid move: ".concat(move));
        } else {
          throw new Error("Invalid move: ".concat(JSON.stringify(move)));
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
      var _a, _b, _c, _d;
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
        for (let i2 = 0, len = ROOKS[us].length; i2 < len; i2++) {
          if (move.from === ROOKS[us][i2].square && this._castling[us] & ROOKS[us][i2].flag) {
            this._castling[us] ^= ROOKS[us][i2].flag;
            break;
          }
        }
      }
      if (this._castling[them]) {
        for (let i2 = 0, len = ROOKS[them].length; i2 < len; i2++) {
          if (move.to === ROOKS[them][i2].square && this._castling[them] & ROOKS[them][i2].flag) {
            this._castling[them] ^= ROOKS[them][i2].flag;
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
        if (!(move.to - 1 & 136) && ((_a = this._board[move.to - 1]) == null ? void 0 : _a.type) === PAWN && ((_b = this._board[move.to - 1]) == null ? void 0 : _b.color) === them || !(move.to + 1 & 136) && ((_c = this._board[move.to + 1]) == null ? void 0 : _c.type) === PAWN && ((_d = this._board[move.to + 1]) == null ? void 0 : _d.color) === them) {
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
      if (old === void 0) {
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
    pgn({ newline = "\n", maxWidth = 0 } = {}) {
      const result = [];
      let headerExists = false;
      for (const i2 in this._header) {
        const headerTag = this._header[i2];
        if (headerTag)
          result.push("[".concat(i2, ' "').concat(this._header[i2], '"]') + newline);
        headerExists = true;
      }
      if (headerExists && this._history.length) {
        result.push(newline);
      }
      const appendComment = (moveString2) => {
        const comment = this._comments[this.fen()];
        if (typeof comment !== "undefined") {
          const delimiter = moveString2.length > 0 ? " " : "";
          moveString2 = "".concat(moveString2).concat(delimiter, "{").concat(comment, "}");
        }
        return moveString2;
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
          const prefix = "".concat(this._moveNumber, ". ...");
          moveString = moveString ? "".concat(moveString, " ").concat(prefix) : prefix;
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
      for (let i2 = 0; i2 < moves.length; i2++) {
        if (currentWidth + moves[i2].length > maxWidth) {
          if (moves[i2].includes("{")) {
            currentWidth = wrapComment(currentWidth, moves[i2]);
            continue;
          }
        }
        if (currentWidth + moves[i2].length > maxWidth && i2 !== 0) {
          if (result[result.length - 1] === " ") {
            result.pop();
          }
          result.push(newline);
          currentWidth = 0;
        } else if (i2 !== 0) {
          result.push(" ");
          currentWidth++;
        }
        result.push(moves[i2]);
        currentWidth += moves[i2].length;
      }
      return result.join("");
    }
    /**
     * @deprecated Use `setHeader` and `getHeaders` instead. This method will return null header tags (which is not what you want)
     */
    header(...args) {
      for (let i2 = 0; i2 < args.length; i2 += 2) {
        if (typeof args[i2] === "string" && typeof args[i2 + 1] === "string") {
          this._header[args[i2]] = args[i2 + 1];
        }
      }
      return this._header;
    }
    // TODO: value validation per spec
    setHeader(key, value) {
      var _a;
      this._header[key] = (_a = value != null ? value : SEVEN_TAG_ROSTER[key]) != null ? _a : null;
      return this.getHeaders();
    }
    removeHeader(key) {
      if (key in this._header) {
        this._header[key] = SEVEN_TAG_ROSTER[key] || null;
        return true;
      }
      return false;
    }
    // return only non-null headers (omit placemarker nulls)
    getHeaders() {
      const nonNullHeaders = {};
      for (const [key, value] of Object.entries(this._header)) {
        if (value !== null) {
          nonNullHeaders[key] = value;
        }
      }
      return nonNullHeaders;
    }
    loadPgn(pgn2, { strict = false, newlineChar = "\r?\n" } = {}) {
      if (newlineChar !== "\r?\n") {
        pgn2 = pgn2.replace(new RegExp(newlineChar, "g"), "\n");
      }
      const parsedPgn = peg$parse(pgn2);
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
      let node2 = parsedPgn.root;
      while (node2) {
        if (node2.move) {
          const move = this._moveFromSan(node2.move, strict);
          if (move == null) {
            throw new Error("Invalid move in PGN: ".concat(node2.move));
          } else {
            this._makeMove(move);
            this._incPositionCount();
          }
        }
        if (node2.comment !== void 0) {
          this._comments[this.fen()] = node2.comment;
        }
        node2 = node2.variations[0];
      }
      const result = parsedPgn.result;
      if (result && Object.keys(this._header).length && this._header["Result"] !== result) {
        this.setHeader("Result", result);
      }
    }
    /*
     * Convert a move from 0x88 coordinates to Standard Algebraic Notation
     * (SAN)
     *
     * @param {boolean} strict Use the strict SAN parser. It will throw errors
     * on overly disambiguated moves (see below):
     *
     * r1bqkbnr/ppp2ppp/2n5/1B1pP3/4P3/8/PPPP2PP/RNBQK1NR b KQkq - 2 4
     * 4. ... Nge7 is overly disambiguated because the knight on c6 is pinned
     * 4. ... Ne7 is technically the valid SAN
     */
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
    // convert a move from Standard Algebraic Notation (SAN) to 0x88 coordinates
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
      for (let i2 = 0, len = moves.length; i2 < len; i2++) {
        if (cleanMove === strippedSan(this._moveToSan(moves[i2], moves))) {
          return moves[i2];
        }
      }
      if (strict) {
        return null;
      }
      let piece = void 0;
      let matches = void 0;
      let from = void 0;
      let to = void 0;
      let promotion = void 0;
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
      for (let i2 = 0, len = moves.length; i2 < len; i2++) {
        if (!from) {
          if (cleanMove === strippedSan(this._moveToSan(moves[i2], moves)).replace("x", "")) {
            return moves[i2];
          }
        } else if ((!piece || piece.toLowerCase() == moves[i2].piece) && Ox88[from] == moves[i2].from && Ox88[to] == moves[i2].to && (!promotion || promotion.toLowerCase() == moves[i2].promotion)) {
          return moves[i2];
        } else if (overlyDisambiguated) {
          const square = algebraic(moves[i2].from);
          if ((!piece || piece.toLowerCase() == moves[i2].piece) && Ox88[to] == moves[i2].to && (from == square[0] || from == square[1]) && (!promotion || promotion.toLowerCase() == moves[i2].promotion)) {
            return moves[i2];
          }
        }
      }
      return null;
    }
    ascii() {
      let s2 = "   +------------------------+\n";
      for (let i2 = Ox88.a8; i2 <= Ox88.h1; i2++) {
        if (file(i2) === 0) {
          s2 += " " + "87654321"[rank(i2)] + " |";
        }
        if (this._board[i2]) {
          const piece = this._board[i2].type;
          const color = this._board[i2].color;
          const symbol = color === WHITE ? piece.toUpperCase() : piece.toLowerCase();
          s2 += " " + symbol + " ";
        } else {
          s2 += " . ";
        }
        if (i2 + 1 & 136) {
          s2 += "|\n";
          i2 += 8;
        }
      }
      s2 += "   +------------------------+\n";
      s2 += "     a  b  c  d  e  f  g  h";
      return s2;
    }
    perft(depth) {
      const moves = this._moves({ legal: false });
      let nodes = 0;
      const color = this._turn;
      for (let i2 = 0, len = moves.length; i2 < len; i2++) {
        this._makeMove(moves[i2]);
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
      for (let i2 = Ox88.a8; i2 <= Ox88.h1; i2++) {
        if (this._board[i2] == null) {
          row.push(null);
        } else {
          row.push({
            square: algebraic(i2),
            type: this._board[i2].type,
            color: this._board[i2].color
          });
        }
        if (i2 + 1 & 136) {
          output.push(row);
          row = [];
          i2 += 8;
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
    /*
     * Keeps track of position occurrence counts for the purpose of repetition
     * checking. Old positions are removed from the map if their counts are reduced to 0.
     */
    _getPositionCount(hash) {
      var _a;
      return (_a = this._positionCount.get(hash)) != null ? _a : 0;
    }
    _incPositionCount() {
      var _a;
      this._positionCount.set(this._hash, ((_a = this._positionCount.get(this._hash)) != null ? _a : 0) + 1);
    }
    _decPositionCount(hash) {
      var _a;
      const currentCount = (_a = this._positionCount.get(hash)) != null ? _a : 0;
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
    /**
     * @deprecated Renamed to `removeComment` for consistency
     */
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
    /**
     * @deprecated Renamed to `removeComments` for consistency
     */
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
      for (const side2 of [KING, QUEEN]) {
        if (rights[side2] !== void 0) {
          if (rights[side2]) {
            this._castling[color] |= SIDES[side2];
          } else {
            this._castling[color] &= ~SIDES[side2];
          }
        }
      }
      this._updateCastlingRights();
      const result = this.getCastlingRights(color);
      return (rights[KING] === void 0 || rights[KING] === result[KING]) && (rights[QUEEN] === void 0 || rights[QUEEN] === result[QUEEN]);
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
  };

  // src/chess/moveUtils.ts
  var UCI_PATTERN = /^[a-h][1-8][a-h][1-8][qrbn]?$/i;
  function isUci(value) {
    return UCI_PATTERN.test(value);
  }
  function uciToDescriptor(value) {
    if (!isUci(value)) {
      throw new Error("Not a UCI move: ".concat(value));
    }
    const promotion = value.length === 5 ? value[4].toLowerCase() : void 0;
    return {
      from: value.slice(0, 2).toLowerCase(),
      to: value.slice(2, 4).toLowerCase(),
      ...promotion ? { promotion } : {}
    };
  }
  function toUci(move) {
    var _a;
    return "".concat(move.from).concat(move.to).concat((_a = move.promotion) != null ? _a : "");
  }
  function moveToRecord(move, index) {
    var _a;
    const isKingsideCastle = move.isKingsideCastle() || move.flags.includes("k");
    const isQueensideCastle = move.isQueensideCastle() || move.flags.includes("q");
    const isCastle = isKingsideCastle || isQueensideCastle;
    const isEnPassant = move.isEnPassant();
    const captured = (_a = move.captured) != null ? _a : isEnPassant ? "p" : void 0;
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
  var ChessGame = class {
    constructor(fen = STANDARD_FEN) {
      __publicField(this, "chess");
      __publicField(this, "moves", []);
      __publicField(this, "cursor", 0);
      __publicField(this, "startFen", STANDARD_FEN);
      __publicField(this, "headers", {});
      validatePosition(fen);
      this.startFen = fen;
      this.chess = new Chess(fen);
    }
    /** Start a brand new standard game (or from a custom legal FEN). */
    newGame(fen = STANDARD_FEN) {
      validatePosition(fen);
      this.startFen = fen;
      this.headers = {};
      this.moves = [];
      this.cursor = 0;
      this.chess = new Chess(fen);
      return this.snapshot();
    }
    /** Load a position directly; history is cleared. */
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
      return this.chess.board().map(
        (row) => row.map(
          (piece) => piece ? {
            square: piece.square,
            type: piece.type,
            color: piece.color
          } : null
        )
      );
    }
    /** Legal moves from the current position, optionally for one square. */
    getLegalMoves(square) {
      const verbose = square ? this.chess.moves({ verbose: true, square }) : this.chess.moves({ verbose: true });
      return verbose.map(
        (move) => toUci({ from: move.from, to: move.to, promotion: move.promotion })
      );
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
    /** Attempt a move. Illegal moves are rejected, never simulated. */
    playMove(input) {
      try {
        const descriptor = typeof input === "string" && isUci(input) ? uciToDescriptor(input) : input;
        const played = this.chess.move(descriptor);
        this.moves.length = this.cursor;
        const record2 = moveToRecord(played, this.cursor);
        this.moves.push(record2);
        this.cursor++;
        return { ok: true, move: record2, snapshot: this.snapshot() };
      } catch (error) {
        return { ok: false, error: errorMessage(error), snapshot: this.snapshot() };
      }
    }
    undo() {
      if (this.cursor === 0) return { ok: false, snapshot: this.snapshot() };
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
    /** Jump directly to a ply (0 = before the first move). */
    goToPly(ply) {
      if (!Number.isInteger(ply) || ply < 0 || ply > this.moves.length) {
        return { ok: false, snapshot: this.snapshot() };
      }
      this.replayTo(ply);
      return { ok: true, snapshot: this.snapshot() };
    }
    /**
     * Remove plies from the end of the recorded line (play-mode takeback).
     * Unlike `undo`, the moves are discarded, so neither `exportFullPgn()` nor a
     * later save can resurrect them. Requesting more plies than exist clears the
     * line instead of throwing.
     */
    takeBack(plies = 1) {
      const remove = Math.min(Math.max(0, Math.floor(plies)), this.moves.length);
      if (remove === 0) return { ok: false, snapshot: this.snapshot() };
      this.moves.length -= remove;
      this.replayTo(Math.min(this.cursor, this.moves.length));
      return { ok: true, snapshot: this.snapshot() };
    }
    /** Position payload for the UCI layer, including move history for repetition. */
    getEnginePosition() {
      const uciMoves = this.moves.slice(0, this.cursor).map((move) => move.uci);
      const tail = uciMoves.length > 0 ? " moves ".concat(uciMoves.join(" ")) : "";
      return {
        fen: this.chess.fen(),
        uciMoves,
        uciPositionCommand: "position fen ".concat(this.startFen).concat(tail)
      };
    }
    /** PGN of the currently visible line (undone moves are excluded). */
    exportPgn() {
      return this.buildPgn(this.cursor);
    }
    /**
     * PGN of the complete recorded line, including moves hidden by undo.
     * Used for saved games so no move is silently lost.
     */
    exportFullPgn() {
      return this.buildPgn(this.moves.length);
    }
    buildPgn(plyCount) {
      const temp = new Chess(this.startFen);
      for (const move of this.moves.slice(0, plyCount)) {
        temp.move({ from: move.from, to: move.to, promotion: move.promotion });
      }
      for (const [key, value] of Object.entries(this.headers)) {
        if (value) temp.setHeader(key, value);
      }
      if (this.startFen !== STANDARD_FEN) {
        temp.setHeader("SetUp", "1");
        temp.setHeader("FEN", this.startFen);
      }
      return temp.pgn();
    }
    /** Import a PGN mainline. Headers and a custom FEN are preserved. */
    importPgn(pgn2) {
      const temp = new Chess();
      temp.loadPgn(pgn2);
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
    /** Everything the UI needs after any state change. */
    snapshot() {
      const inCheck = this.chess.isCheck();
      const isCheckmate = this.chess.isCheckmate();
      const isStalemate = this.chess.isStalemate();
      const isDraw = this.chess.isDraw();
      let status = "playing";
      if (isCheckmate) status = "checkmate";
      else if (isStalemate) status = "stalemate";
      else if (isDraw) status = "draw";
      else if (inCheck) status = "check";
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
      for (let i2 = 0; i2 < ply; i2++) {
        const move = this.moves[i2];
        this.chess.move({
          from: move.from,
          to: move.to,
          promotion: move.promotion
        });
      }
      this.cursor = ply;
    }
  };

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
    if (!Number.isFinite(number)) return fallback;
    return Math.max(min, Math.min(max, Math.round(number)));
  }
  function side(value) {
    return value === "w" || value === "b" ? value : null;
  }
  function otherSide(color) {
    return color === "w" ? "b" : "w";
  }
  function normalizeClockConfig(value) {
    const source = value != null ? value : {};
    return {
      initialSeconds: clampInteger(
        source.initialSeconds,
        CLOCK_LIMITS.minInitialSeconds,
        CLOCK_LIMITS.maxInitialSeconds,
        DEFAULT_CONFIG.initialSeconds
      ),
      incrementSeconds: clampInteger(
        source.incrementSeconds,
        0,
        CLOCK_LIMITS.maxIncrementSeconds,
        DEFAULT_CONFIG.incrementSeconds
      )
    };
  }
  function defaultSavedClock(config = DEFAULT_CONFIG) {
    const safe = normalizeClockConfig(config);
    const initialMs = safe.initialSeconds * 1e3;
    return {
      ...safe,
      whiteRemainingMs: initialMs,
      blackRemainingMs: initialMs,
      active: "w",
      winner: null
    };
  }
  function normalizeSavedClock(value) {
    if (!value || typeof value !== "object") return null;
    const source = value;
    const config = normalizeClockConfig(source);
    return {
      ...config,
      whiteRemainingMs: clampInteger(
        source.whiteRemainingMs,
        0,
        CLOCK_LIMITS.maxInitialSeconds * 1e3,
        config.initialSeconds * 1e3
      ),
      blackRemainingMs: clampInteger(
        source.blackRemainingMs,
        0,
        CLOCK_LIMITS.maxInitialSeconds * 1e3,
        config.initialSeconds * 1e3
      ),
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
    var _a;
    return {
      ...(_a = normalizeSavedClock(saved)) != null ? _a : defaultSavedClock(),
      running: false,
      deadlineAt: null
    };
  }
  function resumeSavedClockForPlay(saved, sideToMove2, fallback = DEFAULT_CONFIG, now = Date.now()) {
    const normalized = normalizeSavedClock(saved);
    if (!normalized) return createClockForSide(fallback, sideToMove2, now);
    if (normalized.winner) return clockFromSaved(normalized);
    const aligned = {
      ...clockFromSaved(normalized),
      active: sideToMove2,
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
    if (!state.running || !state.active || state.deadlineAt === null) return state;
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
    if (!stopped.active) return stopped;
    return {
      ...withRemaining(stopped, stopped.active, 0),
      active: null,
      running: false,
      deadlineAt: null,
      winner: otherSide(stopped.active)
    };
  }
  function resumeClock(state, now = Date.now()) {
    if (state.running || state.winner || !state.active) return state;
    const left = remainingFor(state, state.active);
    if (left <= 0) return flagClock(state, now);
    return { ...state, running: true, deadlineAt: now + left };
  }
  function alignClockSide(state, side2, now = Date.now()) {
    if (state.winner || state.active === side2) return state;
    const wasRunning = state.running;
    const stopped = freeze(state, now);
    const left = remainingFor(stopped, side2);
    if (left <= 0) return flagClock({ ...stopped, active: side2 }, now);
    return {
      ...stopped,
      active: side2,
      running: wasRunning,
      deadlineAt: wasRunning ? now + left : null
    };
  }
  function applyMoveClock(state, mover, now = Date.now()) {
    if (state.winner || state.active !== mover) return state;
    const wasRunning = state.running;
    const stopped = freeze(state, now);
    const moverMs = remainingFor(stopped, mover);
    if (moverMs <= 0) return flagClock(stopped, now);
    const incremented = withRemaining(
      stopped,
      mover,
      moverMs + state.incrementSeconds * 1e3
    );
    const next = otherSide(mover);
    const nextMs = remainingFor(incremented, next);
    if (nextMs <= 0) return flagClock(incremented, now);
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
    const total = Math.max(0, Math.ceil(ms / 1e3));
    const minutes = Math.floor(total / 60);
    const seconds = total % 60;
    return "".concat(String(minutes).padStart(2, "0"), ":").concat(String(seconds).padStart(2, "0"));
  }

  // src/shared/analysisArrows.ts
  function uciOf(move) {
    var _a;
    return "".concat(move.from).concat(move.to).concat((_a = move.promotion) != null ? _a : "");
  }
  function analysisArrowMoves(lines, fen, analysedFen) {
    if (!analysedFen || analysedFen !== fen) return [];
    let chess;
    try {
      chess = new Chess(fen);
    } catch (e2) {
      return [];
    }
    const legal = new Set(
      chess.moves({ verbose: true }).map((move) => uciOf(move))
    );
    const result = [];
    for (const line of lines.slice(0, 3)) {
      const uci = line.pv[0];
      if (!uci || typeof uci !== "string") continue;
      if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)) continue;
      if (!legal.has(uci)) continue;
      if (!result.includes(uci)) result.push(uci);
      if (result.length === 3) break;
    }
    return result;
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
      // Leaving a preview is always possible, even at the first move.
      prev: atStart && !input.inPreview,
      next: atEnd,
      last: atEnd
    };
  }

  // src/client/api.ts
  var fetchClient = {
    request(path, init) {
      return fetch(path, init);
    }
  };
  var client = fetchClient;
  function setApiClient(next) {
    client = next;
  }
  function jsonPost(body) {
    return {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    };
  }
  var gamePath = (id) => "/api/games/".concat(encodeURIComponent(id));
  var api = {
    /** Escape hatch for the few places that build their own path/method. */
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
      return client.request("/api/wake-lock/".concat(active ? "acquire" : "release"), {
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
      return client.request("".concat(gamePath(gameId), "/analysis?mode=").concat(encodeURIComponent(mode)));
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
      return client.request("".concat(gamePath(id), "/pgn"));
    },
    importPgn(pgn2) {
      return client.request("/api/pgn/import", jsonPost({ pgn: pgn2 }));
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

  // src/client/tauriBridge.ts
  function browserGlobal() {
    return typeof globalThis === "object" ? globalThis : window;
  }
  function tauriBridgeFromWindow(scope = browserGlobal()) {
    var _a, _b, _c, _d;
    const globals = scope;
    const invoke = (_b = (_a = globals.__TAURI__) == null ? void 0 : _a.core) == null ? void 0 : _b.invoke;
    const listen = (_d = (_c = globals.__TAURI__) == null ? void 0 : _c.event) == null ? void 0 : _d.listen;
    if (typeof invoke !== "function" || typeof listen !== "function") return null;
    return {
      invoke: (command, args) => invoke(command, args),
      listen: (event, handler) => listen(event, handler)
    };
  }

  // src/shared/gameName.ts
  var GAME_NAME_MAX = 80;
  var MONTHS = [
    "\u0698\u0627\u0646\u0648\u06CC\u0647",
    "\u0641\u0648\u0631\u06CC\u0647",
    "\u0645\u0627\u0631\u0633",
    "\u0622\u0648\u0631\u06CC\u0644",
    "\u0645\u0647",
    "\u0698\u0648\u0626\u0646",
    "\u0698\u0648\u0626\u06CC\u0647",
    "\u0627\u0648\u062A",
    "\u0633\u067E\u062A\u0627\u0645\u0628\u0631",
    "\u0627\u06A9\u062A\u0628\u0631",
    "\u0646\u0648\u0627\u0645\u0628\u0631",
    "\u062F\u0633\u0627\u0645\u0628\u0631"
  ];
  function normalizeGameName(value) {
    var _a;
    if (typeof value !== "string") return null;
    for (const char of value) {
      const code = (_a = char.codePointAt(0)) != null ? _a : 0;
      if (code < 32 || code === 127) return null;
    }
    const name = value.trim().replace(/\s+/g, " ");
    if (name.length === 0 || name.length > GAME_NAME_MAX) return null;
    return name;
  }
  function defaultGameName(iso) {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "\u0628\u0627\u0632\u06CC \u0628\u062F\u0648\u0646 \u0646\u0627\u0645";
    return "\u0628\u0627\u0632\u06CC ".concat(date.getUTCDate(), " ").concat(MONTHS[date.getUTCMonth()], " ").concat(date.getUTCFullYear());
  }
  function displayGameName(name, createdAt) {
    var _a;
    return (_a = normalizeGameName(name)) != null ? _a : defaultGameName(typeof createdAt === "string" ? createdAt : "");
  }

  // src/storage/signaturePayload.ts
  function signaturePayload(input) {
    return JSON.stringify({
      pgn: input.pgn,
      fen: input.fen,
      startFen: input.startFen,
      white: input.white,
      black: input.black,
      result: input.result,
      moves: input.moves.map((move) => move.uci)
    });
  }

  // src/storage/gameFields.ts
  var UPDATE_COMPARE_KEYS = [
    "white",
    "black",
    "result",
    "fen",
    "startFen",
    "moves",
    "pgn",
    "headers",
    "playerColor",
    "boardOrientation",
    "clock",
    "name",
    "playMode",
    "playHumanColor",
    "playPlayerLevel",
    "playOpponentLevel"
  ];

  // src/shared/id.ts
  function randomId() {
    const runtime = typeof globalThis === "object" ? globalThis : window;
    const source = runtime.crypto;
    if (source && typeof source.randomUUID === "function") return source.randomUUID();
    const bytes = new Uint8Array(16);
    source.getRandomValues(bytes);
    bytes[6] = bytes[6] & 15 | 64;
    bytes[8] = bytes[8] & 63 | 128;
    const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
    return "".concat(hex.slice(0, 8), "-").concat(hex.slice(8, 12), "-").concat(hex.slice(12, 16), "-").concat(hex.slice(16, 20), "-").concat(hex.slice(20));
  }

  // src/storage/tauriGameStorage.ts
  var ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  async function sha256Hex(text2) {
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text2));
    return Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
  }
  function newId() {
    return randomId();
  }
  function parseRecord(contents) {
    try {
      const value = JSON.parse(contents);
      if (typeof (value == null ? void 0 : value.id) !== "string" || typeof (value == null ? void 0 : value.pgn) !== "string") return null;
      return value;
    } catch (e2) {
      return null;
    }
  }
  function createSerializer() {
    let tail = Promise.resolve();
    return function serialize(work) {
      const result = tail.then(work, work);
      tail = result.then(
        () => void 0,
        () => void 0
      );
      return result;
    };
  }
  var TauriGameStore = class {
    constructor(bridge) {
      __publicField(this, "bridge", bridge);
      __publicField(this, "serialize", createSerializer());
    }
    read(id) {
      return this.bridge.invoke("storage_read", { kind: "games", id });
    }
    write(id, record2) {
      const contents = JSON.stringify(record2, null, 2);
      return this.bridge.invoke("storage_write", { kind: "games", id, contents });
    }
    async all() {
      const documents = await this.bridge.invoke("storage_list", { kind: "games" });
      const games = [];
      for (const contents of documents) {
        const record2 = parseRecord(contents);
        if (record2) games.push(record2);
      }
      return games;
    }
    async save(input, options = {}) {
      return this.serialize(async () => {
        const signature = await sha256Hex(signaturePayload(input));
        if (!options.allowDuplicate) {
          for (const game3 of await this.all()) {
            if (game3.signature === signature) {
              return { ok: false, reason: "duplicate", existingId: game3.id };
            }
          }
        }
        const now = (/* @__PURE__ */ new Date()).toISOString();
        const game2 = {
          ...input,
          id: newId(),
          createdAt: now,
          updatedAt: now,
          signature
        };
        await this.write(game2.id, game2);
        return { ok: true, game: game2 };
      });
    }
    async update(id, input, options = {}) {
      return this.serialize(async () => {
        const existing = await this.get(id);
        if (!existing) return { ok: false, reason: "not-found" };
        if (options.expectedUpdatedAt !== void 0 && options.expectedUpdatedAt !== existing.updatedAt) {
          return { ok: false, reason: "conflict" };
        }
        const nextInput = input.name === void 0 ? { ...input, name: existing.name } : input;
        const keys = UPDATE_COMPARE_KEYS;
        const unchanged = keys.every(
          (key) => {
            var _a, _b;
            return JSON.stringify((_a = existing[key]) != null ? _a : null) === JSON.stringify((_b = nextInput[key]) != null ? _b : null);
          }
        );
        if (unchanged) return { ok: true, game: existing, unchanged: true };
        const game2 = {
          ...nextInput,
          id,
          createdAt: existing.createdAt,
          updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
          signature: await sha256Hex(signaturePayload(nextInput))
        };
        await this.write(id, game2);
        return { ok: true, game: game2, unchanged: false };
      });
    }
    async rename(id, name, options = {}) {
      return this.serialize(async () => {
        const existing = await this.get(id);
        if (!existing) return { ok: false, reason: "not-found" };
        if (options.expectedUpdatedAt !== void 0 && options.expectedUpdatedAt !== existing.updatedAt) {
          return { ok: false, reason: "conflict" };
        }
        const clean2 = normalizeGameName(name);
        if (!clean2) return { ok: false, reason: "invalid-name" };
        if (existing.name === clean2) return { ok: true, game: existing, unchanged: true };
        const game2 = {
          ...existing,
          name: clean2,
          updatedAt: (/* @__PURE__ */ new Date()).toISOString()
        };
        await this.write(id, game2);
        return { ok: true, game: game2, unchanged: false };
      });
    }
    async list() {
      const games = await this.all();
      games.sort((a2, b2) => b2.createdAt.localeCompare(a2.createdAt));
      return games.map((game2) => {
        const { moves, pgn: pgn2, ...summary } = game2;
        return { ...summary, moveCount: moves.length };
      });
    }
    async get(id) {
      if (!ID_PATTERN.test(id)) return null;
      const contents = await this.read(id);
      return contents ? parseRecord(contents) : null;
    }
    async delete(id) {
      return this.serialize(async () => {
        if (!ID_PATTERN.test(id)) return false;
        return this.bridge.invoke("storage_delete", { kind: "games", id });
      });
    }
  };
  var TauriAnalysisStore = class {
    constructor(bridge) {
      __publicField(this, "bridge", bridge);
    }
    async save(record2) {
      if (!ID_PATTERN.test(record2.gameId)) throw new Error("invalid game id");
      await this.bridge.invoke("storage_write", {
        kind: "analysis",
        id: record2.gameId,
        contents: JSON.stringify(record2, null, 2)
      });
      return record2;
    }
    async get(gameId) {
      if (!ID_PATTERN.test(gameId)) return null;
      const contents = await this.bridge.invoke("storage_read", {
        kind: "analysis",
        id: gameId
      });
      if (!contents) return null;
      try {
        const value = JSON.parse(contents);
        return typeof (value == null ? void 0 : value.gameId) === "string" ? value : null;
      } catch (e2) {
        return null;
      }
    }
    async delete(gameId) {
      if (!ID_PATTERN.test(gameId)) return false;
      return this.bridge.invoke("storage_delete", { kind: "analysis", id: gameId });
    }
    async clear() {
      const documents = await this.bridge.invoke("storage_list", { kind: "analysis" });
      for (const contents of documents) {
        try {
          const value = JSON.parse(contents);
          if (typeof (value == null ? void 0 : value.gameId) === "string") {
            await this.bridge.invoke("storage_delete", {
              kind: "analysis",
              id: value.gameId
            });
          }
        } catch (e2) {
        }
      }
    }
  };

  // src/shared/uciInput.ts
  var UCI_MAX_COMMAND_LENGTH = 8192;
  var UCI_MAX_FEN_LENGTH = 256;
  var UCI_MAX_MOVES = 512;
  var InvalidUciInputError = class extends Error {
    constructor(message2 = "\u0648\u0631\u0648\u062F\u06CC \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A.") {
      super(message2);
      this.name = "InvalidUciInputError";
    }
  };
  function assertText(value, maxLength) {
    var _a;
    if (typeof value !== "string" || value.length === 0) {
      throw new InvalidUciInputError();
    }
    if (value.length > maxLength) throw new InvalidUciInputError();
    for (const char of value) {
      const code = (_a = char.codePointAt(0)) != null ? _a : 0;
      if (code < 32 || code === 127) throw new InvalidUciInputError();
    }
    return value;
  }
  function validateFenInput(value) {
    const raw = assertText(value, UCI_MAX_FEN_LENGTH).trim();
    const fields = raw.split(/\s+/);
    if (fields.length !== 6) throw new InvalidUciInputError();
    const fen = fields.join(" ");
    if (!validateFen(fen).ok) throw new InvalidUciInputError();
    try {
      new Chess(fen);
    } catch (e2) {
      throw new InvalidUciInputError();
    }
    return fen;
  }
  var UCI_MOVE = /^[a-h][1-8][a-h][1-8][qrbn]?$/;
  function validateUciMoveInput(value) {
    const move = assertText(value, 8).toLowerCase();
    if (!UCI_MOVE.test(move)) throw new InvalidUciInputError();
    return move;
  }
  function validateMoveListInput(value, fen) {
    if (!Array.isArray(value)) throw new InvalidUciInputError();
    if (value.length > UCI_MAX_MOVES) throw new InvalidUciInputError();
    const board = new Chess(validateFenInput(fen));
    const moves = [];
    for (const raw of value) {
      const uci = validateUciMoveInput(raw);
      const from = uci.slice(0, 2);
      const to = uci.slice(2, 4);
      const promotion = uci.length === 5 ? uci[4] : void 0;
      try {
        board.move({ from, to, promotion });
      } catch (e2) {
        throw new InvalidUciInputError();
      }
      moves.push(uci);
    }
    return moves;
  }
  function validatePositionCommandInput(value) {
    const command = assertText(value, UCI_MAX_COMMAND_LENGTH).trim();
    if (!command.startsWith("position fen ")) throw new InvalidUciInputError();
    const rest = command.slice("position fen ".length);
    const marker = " moves ";
    const split = rest.indexOf(marker);
    const fenPart = split >= 0 ? rest.slice(0, split) : rest;
    const movesPart = split >= 0 ? rest.slice(split + marker.length) : "";
    const fen = validateFenInput(fenPart);
    if (split >= 0 && movesPart.length === 0) throw new InvalidUciInputError();
    const moves = movesPart ? validateMoveListInput(movesPart.split(" "), fen) : [];
    return {
      fen,
      moves,
      command: "position fen ".concat(fen).concat(moves.length ? " moves ".concat(moves.join(" ")) : "")
    };
  }
  var ALLOWED_COMMANDS = [
    /^uci$/,
    /^isready$/,
    /^stop$/,
    /^quit$/,
    /^ucinewgame$/,
    /^setoption name (MultiPV|Threads|Hash) value \d+$/,
    /^go (infinite|movetime \d+|depth \d+ movetime \d+)$/,
    // Legitimate internal/test command; user APIs only ever build `position fen`.
    /^position startpos(?: moves [a-h][1-8][a-h][1-8][qrbn]?(?: [a-h][1-8][a-h][1-8][qrbn]?)*)?$/
  ];
  function validateUciCommand(value) {
    const command = assertText(value, UCI_MAX_COMMAND_LENGTH).trim();
    if (command.startsWith("position fen ")) {
      return validatePositionCommandInput(command).command;
    }
    if (!ALLOWED_COMMANDS.some((pattern) => pattern.test(command))) {
      throw new InvalidUciInputError();
    }
    return command;
  }

  // src/engine/stderrBuffer.ts
  var STDERR_MAX_LINES = 40;
  var STDERR_MAX_LINE_LENGTH = 512;
  function pushStderrLine(lines, raw, maxLines = STDERR_MAX_LINES, maxLength = STDERR_MAX_LINE_LENGTH) {
    lines.push(raw.length > maxLength ? raw.slice(0, maxLength) : raw);
    if (lines.length > maxLines) lines.splice(0, lines.length - maxLines);
  }

  // src/engine/bunEngineTransport.ts
  async function pumpLines(stream, onLine) {
    const reader = stream.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let index;
        while ((index = buffer.indexOf("\n")) >= 0) {
          onLine(buffer.slice(0, index).replace(/\r$/, ""));
          buffer = buffer.slice(index + 1);
        }
      }
      if (buffer.length > 0) onLine(buffer.replace(/\r$/, ""));
    } finally {
      reader.releaseLock();
    }
  }
  function createBunTransport(path, handlers) {
    const proc = Bun.spawn({
      cmd: [path],
      stdin: "pipe",
      stdout: "pipe",
      stderr: "pipe"
    });
    void pumpLines(proc.stdout, handlers.onLine).catch((error) => {
      handlers.onError(error instanceof Error ? error : new Error(String(error)));
    });
    void pumpLines(proc.stderr, handlers.onStderrLine).catch(() => {
    });
    return {
      path,
      write(command) {
        proc.stdin.write(command.endsWith("\n") ? command : "".concat(command, "\n"));
      },
      kill() {
        proc.kill();
      },
      waitForExit() {
        return proc.exited.then(() => void 0);
      }
    };
  }
  var bunEngineTransportFactory = createBunTransport;

  // src/engine/UciEngine.ts
  var UciEngine = class {
    constructor(path, transportFactory = bunEngineTransportFactory) {
      __publicField(this, "path");
      __publicField(this, "transport");
      __publicField(this, "waiters", []);
      __publicField(this, "subscribers", []);
      __publicField(this, "stderrLines", []);
      __publicField(this, "idLines", []);
      __publicField(this, "closed", false);
      __publicField(this, "exited", false);
      this.path = path;
      this.transport = transportFactory(path, {
        onLine: (line) => this.onLine(line),
        onStderrLine: (line) => pushStderrLine(this.stderrLines, line),
        onError: (error) => this.rejectAll(error)
      });
      void this.transport.waitForExit().then(() => {
        this.exited = true;
        this.rejectAll(new Error("Stockfish process exited unexpectedly"));
      });
    }
    /** Subscribe to every stdout line. Returns an unsubscribe function. */
    subscribe(listener) {
      this.subscribers.push(listener);
      return () => {
        const i2 = this.subscribers.indexOf(listener);
        if (i2 >= 0) this.subscribers.splice(i2, 1);
      };
    }
    /** Send a raw UCI command (a trailing newline is added when missing). */
    send(command) {
      if (this.closed) throw new Error("UCI engine is already closed");
      this.transport.write(validateUciCommand(command));
    }
    /** Register a waiter BEFORE writing, then send the command. Avoids races. */
    async request(command, predicate, timeoutMs = 1e4, label = "response") {
      const pending = this.waitFor(predicate, timeoutMs, label);
      this.send(command);
      return pending;
    }
    waitFor(predicate, timeoutMs = 1e4, label = "response") {
      if (this.closed) {
        return Promise.reject(new Error("UCI engine is already closed"));
      }
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          const i2 = this.waiters.findIndex((w2) => w2.timer === timer);
          if (i2 >= 0) this.waiters.splice(i2, 1);
          const tail = this.stderrLines.slice(-3).join(" | ");
          reject(
            new Error(
              "Timeout after ".concat(timeoutMs, "ms waiting for ").concat(label) + (tail ? " \u2014 stderr: ".concat(tail) : "")
            )
          );
        }, timeoutMs);
        this.waiters.push({ predicate, resolve, reject, timer, label });
      });
    }
    getStderr() {
      return this.stderrLines.join("\n");
    }
    /** Real UCI identification string, e.g. "Stockfish 19". */
    engineVersion() {
      const name = this.idLines.find((line) => line.startsWith("id name "));
      return name ? name.slice("id name ".length).trim() : "unknown";
    }
    isRunning() {
      return !this.exited && !this.closed;
    }
    async close() {
      if (this.closed) return;
      this.closed = true;
      try {
        this.transport.write("quit");
      } catch (e2) {
      }
      const killer = setTimeout(() => {
        if (!this.exited) this.transport.kill();
      }, 2e3);
      try {
        await this.transport.waitForExit();
      } finally {
        clearTimeout(killer);
        if (!this.exited) this.transport.kill();
        this.rejectAll(new Error("UCI engine closed"));
      }
    }
    onLine(line) {
      if (line.startsWith("id name ") || line.startsWith("id author ")) {
        this.idLines.push(line);
      }
      for (const listener of this.subscribers) {
        try {
          listener(line);
        } catch (e2) {
        }
      }
      for (let i2 = this.waiters.length - 1; i2 >= 0; i2--) {
        const waiter = this.waiters[i2];
        if (waiter.predicate(line)) {
          clearTimeout(waiter.timer);
          this.waiters.splice(i2, 1);
          waiter.resolve(line);
        }
      }
    }
    rejectAll(error) {
      while (this.waiters.length > 0) {
        const waiter = this.waiters.pop();
        clearTimeout(waiter.timer);
        waiter.reject(error);
      }
    }
  };

  // src/engine/uciParser.ts
  function tokenAfter(tokens, key) {
    const i2 = tokens.indexOf(key);
    return i2 >= 0 ? tokens[i2 + 1] : void 0;
  }
  function parseInfo(line) {
    var _a;
    if (!line.startsWith("info ")) return null;
    const tokens = line.split(/\s+/);
    const depth = Number(tokenAfter(tokens, "depth"));
    const multipvRaw = (_a = tokenAfter(tokens, "multipv")) != null ? _a : "1";
    const multipv = Number(multipvRaw);
    const scoreIndex = tokens.indexOf("score");
    const scoreKind = scoreIndex >= 0 ? tokens[scoreIndex + 1] : void 0;
    const scoreValue = Number(scoreIndex >= 0 ? tokens[scoreIndex + 2] : NaN);
    let score = null;
    if (scoreKind === "cp" && Number.isFinite(scoreValue)) {
      score = { kind: "cp", value: scoreValue };
    } else if (scoreKind === "mate" && Number.isFinite(scoreValue)) {
      score = { kind: "mate", value: scoreValue };
    }
    const pvIndex = tokens.indexOf("pv");
    const pv = pvIndex >= 0 ? tokens.slice(pvIndex + 1) : [];
    if (!Number.isInteger(depth) || depth < 1 || !Number.isInteger(multipv) || !score || pv.length === 0) {
      return null;
    }
    const lower = tokens.includes("lowerbound");
    const upper = tokens.includes("upperbound");
    const bound = lower ? "lower" : upper ? "upper" : void 0;
    return {
      multipv,
      depth,
      score,
      pv,
      raw: line,
      exact: bound === void 0,
      ...bound ? { bound } : {}
    };
  }
  function parseBestmove(line) {
    var _a;
    if (!line.startsWith("bestmove ")) return null;
    return (_a = line.split(/\s+/)[1]) != null ? _a : null;
  }
  function collectAnalysis(lines, expected = 3) {
    const byDepth = /* @__PURE__ */ new Map();
    let bestmove = null;
    let infoLineCount = 0;
    for (const raw of lines) {
      const line = parseInfo(raw);
      if (line) {
        infoLineCount++;
        if (!(line.multipv >= 1 && line.multipv <= 3)) continue;
        if (line.exact !== false && line.bound === void 0) {
          let byIndex = byDepth.get(line.depth);
          if (!byIndex) {
            byIndex = /* @__PURE__ */ new Map();
            byDepth.set(line.depth, byIndex);
          }
          byIndex.set(line.multipv, line);
        }
      }
      const move = parseBestmove(raw);
      if (move) bestmove = move;
    }
    const count2 = Number.isInteger(expected) && expected >= 1 ? expected : 3;
    const depths = [...byDepth.keys()].sort((a2, b2) => b2 - a2);
    let chosen = [];
    for (const depth of depths) {
      const byIndex = byDepth.get(depth);
      const batch = [];
      for (let index = 1; index <= count2; index++) {
        const item = byIndex.get(index);
        if (!item) break;
        batch.push(item);
      }
      if (batch.length === count2) {
        chosen = batch;
        break;
      }
    }
    return { lines: chosen, bestmove, infoLineCount };
  }

  // src/server/playBatch.ts
  var PlayBatchCollector = class {
    constructor(expected) {
      __publicField(this, "expected", expected);
      __publicField(this, "batch", []);
      /** Highest valid depth seen; lower depths are late replies from an old search. */
      __publicField(this, "maxDepth", 0);
    }
    /** Returns a snapshot only for a complete, coherent, exact batch. */
    push(info) {
      if (!info || !Number.isInteger(info.multipv) || info.multipv < 1 || info.multipv > this.expected || !Number.isInteger(info.depth) || info.depth < 1 || // Bound scores are inequalities, never definitive candidates.
      info.exact === false || info.bound !== void 0 || !info.score || !Number.isFinite(info.score.value)) {
        return null;
      }
      if (info.depth < this.maxDepth) return null;
      if (info.depth > this.maxDepth) {
        this.maxDepth = info.depth;
        this.batch = [];
      }
      if (this.batch.length >= this.expected * 2) {
        this.batch = [];
        return null;
      }
      this.batch.push(info);
      if (info.multipv !== this.expected) return null;
      const seen = new Set(this.batch.map((item) => item.multipv));
      if (seen.size !== this.batch.length) {
        this.batch = [];
        return null;
      }
      for (let index = 1; index <= this.expected; index++) {
        if (!seen.has(index)) {
          this.batch = [];
          return null;
        }
      }
      const snapshot = [...this.batch].sort((a2, b2) => a2.multipv - b2.multipv);
      this.batch = [];
      return snapshot;
    }
    reset() {
      this.batch = [];
      this.maxDepth = 0;
    }
    get size() {
      return this.batch.length;
    }
  };

  // src/server/analysisService.ts
  var MAX_PENDING_JOBS = 4;
  var defaultLocateEngine = () => null;
  var AnalysisQueueFullError = class extends Error {
    constructor() {
      super("\u0635\u0641 \u062A\u062D\u0644\u06CC\u0644 \u067E\u0631 \u0627\u0633\u062A.");
      this.name = "AnalysisQueueFullError";
    }
  };
  var AnalysisServiceClosedError = class extends Error {
    constructor() {
      super("\u0633\u0631\u0648\u06CC\u0633 \u062A\u062D\u0644\u06CC\u0644 \u0628\u0633\u062A\u0647 \u0634\u062F\u0647 \u0627\u0633\u062A.");
      this.name = "AnalysisServiceClosedError";
    }
  };
  var LIVE_ANALYSIS_OPTIONS = {
    multipv: 3,
    depth: null,
    movetime: 1200,
    threads: 2,
    hash: 64
  };
  function clamp(value, fallback, min, max) {
    const n2 = Number(value);
    if (!Number.isFinite(n2)) return fallback;
    return Math.max(min, Math.min(max, Math.round(n2)));
  }
  function clampMovetime(value) {
    return clamp(value, 1200, 300, 3e3);
  }
  var CANCELLED_MESSAGE = "\u062A\u062D\u0644\u06CC\u0644 \u062A\u0648\u0633\u0637 \u06A9\u0627\u0631\u0628\u0631 \u0645\u062A\u0648\u0642\u0641 \u0634\u062F.";
  var HANDSHAKE_TIMEOUT_MS = 2e4;
  function buildPositionCommand(request) {
    var _a;
    if (request.positionCommand !== void 0) {
      return validatePositionCommandInput(request.positionCommand).command;
    }
    const fen = validateFenInput(request.fen);
    const moves = validateMoveListInput((_a = request.moves) != null ? _a : [], fen);
    return "position fen ".concat(fen).concat(moves.length ? " moves ".concat(moves.join(" ")) : "");
  }
  var AnalysisService = class {
    constructor(engineFactory = (path) => new UciEngine(path), locateEngine) {
      __publicField(this, "engineFactory", engineFactory);
      __publicField(this, "engine", null);
      __publicField(this, "location", null);
      __publicField(this, "initPromise", null);
      __publicField(this, "activeSearch", null);
      __publicField(this, "tail", Promise.resolve());
      __publicField(this, "pending", 0);
      __publicField(this, "closed", false);
      __publicField(this, "closing", null);
      __publicField(this, "closeGeneration", 0);
      __publicField(this, "lastError", null);
      __publicField(this, "stopToken", 0);
      __publicField(this, "locateEngine");
      this.locateEngine = typeof locateEngine === "function" ? locateEngine : () => defaultLocateEngine();
    }
    async status() {
      var _a;
      const location = (_a = this.location) != null ? _a : this.locateEngine();
      let connected = false;
      let engineVersion = null;
      if (location) {
        try {
          const engine = await this.getEngine();
          connected = true;
          engineVersion = engine.engineVersion();
        } catch (e2) {
          connected = false;
        }
      }
      return {
        ok: true,
        connected,
        engine: location,
        error: this.lastError,
        // Bun is absent in the Tauri webview; report the runtime honestly.
        bun: typeof Bun === "undefined" ? "webview" : Bun.version,
        engineVersion
      };
    }
    async engineVersion() {
      const engine = await this.getEngine();
      return engine.engineVersion();
    }
    /** Live MultiPV=3 analysis (phase 3 behaviour, preserved). */
    async analyze(request) {
      const token = this.stopToken;
      return this.enqueue(
        () => this.runSearch(
          request,
          {
            ...LIVE_ANALYSIS_OPTIONS,
            movetime: clampMovetime(request.movetime)
          },
          token
        )
      );
    }
    /** Game analysis: MultiPV=1 with explicit depth and mobile-friendly limits. */
    async analyzeExact(request) {
      const options = {
        multipv: 1,
        depth: clamp(request.depth, 8, 1, 40),
        movetime: clampMovetime(request.movetime),
        threads: clamp(request.threads, 1, 1, 4),
        hash: clamp(request.hash, 32, 16, 256)
      };
      const token = this.stopToken;
      return this.enqueue(async () => {
        try {
          return await this.runSearch(request, options, token);
        } finally {
          await this.restoreLiveOptions();
        }
      });
    }
    /**
     * Full-power play search on the shared engine. Threads/Hash/depth/movetime
     * are never touched; only MultiPV is widened for candidate generation.
     */
    async playSearch(request) {
      const token = this.stopToken;
      return this.enqueue(async () => {
        var _a;
        const engine = await this.getEngine();
        if (token !== this.stopToken) throw new Error(CANCELLED_MESSAGE);
        let safetyTimer = null;
        let safetyStopped = false;
        let stable = false;
        let iterations = 0;
        const collector = new PlayBatchCollector(request.multipv);
        let lastComplete = [];
        let unsubscribe = null;
        let stopSent = false;
        const requestStop = () => {
          if (stopSent) return;
          stopSent = true;
          try {
            engine.send("stop");
          } catch (e2) {
          }
        };
        try {
          if (this.activeSearch) {
            engine.send("stop");
            try {
              await this.activeSearch;
            } catch (e2) {
            }
            this.activeSearch = null;
          }
          if (token !== this.stopToken) throw new Error(CANCELLED_MESSAGE);
          engine.send(
            "setoption name MultiPV value ".concat(clamp(request.multipv, 4, 1, 256))
          );
          await engine.request(
            "isready",
            (line) => line === "readyok",
            HANDSHAKE_TIMEOUT_MS,
            "readyok-after-options"
          );
          if (token !== this.stopToken) throw new Error(CANCELLED_MESSAGE);
          unsubscribe = engine.subscribe((line) => {
            var _a2;
            const info = parseInfo(line);
            if (!info) return;
            const completed = collector.push(info);
            if (!completed) return;
            lastComplete = completed;
            iterations++;
            if (((_a2 = request.onCompleteBatch) == null ? void 0 : _a2.call(request, lastComplete)) === true) {
              stable = true;
              requestStop();
            }
          });
          engine.send(request.positionCommand);
          collector.reset();
          lastComplete = [];
          const search = engine.request(
            "go infinite",
            (line) => line.startsWith("bestmove "),
            3e5,
            "bestmove"
          );
          this.activeSearch = search;
          safetyTimer = setTimeout(() => {
            if (token !== this.stopToken) return;
            safetyStopped = true;
            requestStop();
          }, (_a = request.safetyMs) != null ? _a : 1e4);
          if (token !== this.stopToken) {
            requestStop();
            try {
              await search;
            } catch (e2) {
            }
            throw new Error(CANCELLED_MESSAGE);
          }
          let bestmoveLine;
          try {
            bestmoveLine = await search;
          } finally {
            if (this.activeSearch === search) this.activeSearch = null;
            if (safetyTimer !== null) clearTimeout(safetyTimer);
            if (unsubscribe !== null) unsubscribe();
            unsubscribe = null;
          }
          if (token !== this.stopToken) throw new Error(CANCELLED_MESSAGE);
          return {
            ok: true,
            fen: request.fen,
            bestmove: parseBestmove(bestmoveLine),
            lines: lastComplete,
            iterations,
            stable: stable && !safetyStopped,
            safetyStopped,
            enginePath: engine.path,
            engineVersion: engine.engineVersion()
          };
        } finally {
          collector.reset();
          if (unsubscribe !== null) unsubscribe();
          if (safetyTimer !== null) clearTimeout(safetyTimer);
          await this.restoreLiveOptions();
        }
      });
    }
    /** Stop the current search and invalidate queued searches from this token. */
    async stop() {
      this.stopToken++;
      if (!this.engine || !this.activeSearch) return;
      try {
        this.engine.send("stop");
      } catch (e2) {
      }
      try {
        await this.activeSearch;
      } catch (e2) {
      }
      this.activeSearch = null;
    }
    /** Idempotent, concurrency-safe shutdown; no job may spawn after it. */
    async close() {
      if (this.closing) return this.closing;
      this.closed = true;
      this.closeGeneration++;
      this.stopToken++;
      this.closing = (async () => {
        await this.stop();
        const engine = this.engine;
        this.engine = null;
        this.initPromise = null;
        if (engine) await engine.close().catch(() => void 0);
      })();
      return this.closing;
    }
    enqueue(run) {
      if (this.closed) return Promise.reject(new AnalysisServiceClosedError());
      if (this.pending >= MAX_PENDING_JOBS) {
        return Promise.reject(new AnalysisQueueFullError());
      }
      this.pending++;
      const guardedRun = () => {
        if (this.closed) throw new AnalysisServiceClosedError();
        return run();
      };
      const result = this.tail.then(guardedRun, guardedRun);
      this.tail = result.then(
        () => {
          this.pending--;
        },
        () => {
          this.pending--;
        }
      );
      return result;
    }
    async getEngine() {
      var _a;
      if (this.closed) throw new AnalysisServiceClosedError();
      if ((_a = this.engine) == null ? void 0 : _a.isRunning()) return this.engine;
      if (this.initPromise) return this.initPromise;
      const generation = this.closeGeneration;
      const alive = () => !this.closed && generation === this.closeGeneration;
      const pending = this.initPromise = (async () => {
        const location = this.locateEngine();
        if (!location) {
          throw new Error(
            "Stockfish \u06CC\u0627\u0641\u062A \u0646\u0634\u062F. \u0627\u0628\u062A\u062F\u0627 \u0646\u0635\u0628 \u06A9\u0646\u06CC\u062F: pkg install stockfish \u06CC\u0627 \u0645\u0633\u06CC\u0631 \u0631\u0627 \u0628\u0627 CHESSAI_ENGINE_PATH \u0645\u0634\u062E\u0635 \u06A9\u0646\u06CC\u062F."
          );
        }
        if (!alive()) throw new AnalysisServiceClosedError();
        this.location = location;
        const engine = this.engineFactory(location.path);
        try {
          await engine.request("uci", (l2) => l2 === "uciok", HANDSHAKE_TIMEOUT_MS, "uciok");
          if (!alive()) {
            await engine.close().catch(() => void 0);
            throw new AnalysisServiceClosedError();
          }
          await engine.request("isready", (l2) => l2 === "readyok", HANDSHAKE_TIMEOUT_MS, "readyok");
          if (!alive()) {
            await engine.close().catch(() => void 0);
            throw new AnalysisServiceClosedError();
          }
          this.lastError = null;
          await this.applyOptions(engine, LIVE_ANALYSIS_OPTIONS);
          if (!alive()) {
            await engine.close().catch(() => void 0);
            throw new AnalysisServiceClosedError();
          }
          this.engine = engine;
        } catch (error) {
          if (error instanceof AnalysisServiceClosedError) throw error;
          await engine.close().catch(() => void 0);
          throw error;
        }
        return engine;
      })();
      try {
        return await pending;
      } catch (error) {
        this.lastError = error instanceof Error ? error.message : String(error);
        throw error;
      } finally {
        if (this.initPromise === pending) this.initPromise = null;
      }
    }
    async applyOptions(engine, options) {
      engine.send("setoption name MultiPV value ".concat(options.multipv));
      engine.send("setoption name Threads value ".concat(options.threads));
      engine.send("setoption name Hash value ".concat(options.hash));
      await engine.request(
        "isready",
        (l2) => l2 === "readyok",
        HANDSHAKE_TIMEOUT_MS,
        "readyok-after-options"
      );
    }
    async restoreLiveOptions() {
      var _a;
      if (!((_a = this.engine) == null ? void 0 : _a.isRunning())) return;
      try {
        await this.applyOptions(this.engine, LIVE_ANALYSIS_OPTIONS);
      } catch (error) {
        const message2 = error instanceof Error ? error.message : String(error);
        this.lastError = message2;
        const engine = this.engine;
        this.engine = null;
        this.initPromise = null;
        await engine.close().catch(() => void 0);
        throw new Error("\u062A\u0646\u0638\u06CC\u0645\u0627\u062A \u062A\u062D\u0644\u06CC\u0644 \u0632\u0646\u062F\u0647 \u0628\u0627\u0632\u06AF\u0631\u062F\u0627\u0646\u062F\u0647 \u0646\u0634\u062F: ".concat(message2));
      }
    }
    async runSearch(request, options, token) {
      var _a;
      const started = Date.now();
      const engine = await this.getEngine();
      if (token !== this.stopToken) throw new Error(CANCELLED_MESSAGE);
      const positionCommand = buildPositionCommand(request);
      try {
        if (this.activeSearch) {
          engine.send("stop");
          try {
            await this.activeSearch;
          } catch (e2) {
          }
          this.activeSearch = null;
        }
        if (token !== this.stopToken) {
          throw new Error(CANCELLED_MESSAGE);
        }
        await this.applyOptions(engine, options);
        if (token !== this.stopToken) {
          throw new Error(CANCELLED_MESSAGE);
        }
        const captured = [];
        const unsubscribe = engine.subscribe((line) => captured.push(line));
        let search;
        try {
          engine.send(positionCommand);
          captured.length = 0;
          const go = options.depth === null ? "go movetime ".concat(options.movetime) : "go depth ".concat(options.depth, " movetime ").concat(options.movetime);
          search = engine.request(
            go,
            (line) => line.startsWith("bestmove "),
            options.movetime + 15e3,
            "bestmove"
          );
          this.activeSearch = search;
        } catch (error) {
          unsubscribe();
          throw error;
        }
        if (token !== this.stopToken) {
          engine.send("stop");
          try {
            await search;
          } catch (e2) {
          }
          if (this.activeSearch === search) this.activeSearch = null;
          unsubscribe();
          throw new Error(CANCELLED_MESSAGE);
        }
        try {
          await search;
        } finally {
          if (this.activeSearch === search) this.activeSearch = null;
          unsubscribe();
        }
        if (token !== this.stopToken) {
          throw new Error(CANCELLED_MESSAGE);
        }
        const snapshot = collectAnalysis(captured, options.multipv);
        const depth = snapshot.lines.reduce(
          (max, line) => Math.max(max, line.depth),
          0
        );
        return {
          ok: true,
          fen: (_a = request.fen) != null ? _a : null,
          bestmove: snapshot.bestmove,
          depth,
          lines: snapshot.lines,
          enginePath: engine.path,
          engineVersion: engine.engineVersion(),
          elapsedMs: Date.now() - started
        };
      } catch (error) {
        this.lastError = error instanceof Error ? error.message : String(error);
        throw error;
      }
    }
  };

  // src/chess/openings.ts
  var OPENINGS = [
    { eco: "C50", name: "Italian Game", moves: ["e4", "e5", "Nf3", "Nc6", "Bc4"] },
    { eco: "C60", name: "Ruy Lopez", moves: ["e4", "e5", "Nf3", "Nc6", "Bb5"] },
    { eco: "C42", name: "Petrov Defence", moves: ["e4", "e5", "Nf3", "Nf6"] },
    { eco: "C45", name: "Scotch Game", moves: ["e4", "e5", "Nf3", "Nc6", "d4"] },
    { eco: "C47", name: "Four Knights Game", moves: ["e4", "e5", "Nf3", "Nc6", "Nc3", "Nf6"] },
    { eco: "C30", name: "King's Gambit", moves: ["e4", "e5", "f4"] },
    { eco: "C25", name: "Vienna Game", moves: ["e4", "e5", "Nc3"] },
    { eco: "C41", name: "Philidor Defence", moves: ["e4", "e5", "Nf3", "d6"] },
    {
      eco: "B90",
      name: "Sicilian Defence: Najdorf",
      moves: ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "a6"]
    },
    {
      eco: "B70",
      name: "Sicilian Defence: Dragon",
      moves: ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "g6"]
    },
    { eco: "B22", name: "Sicilian Defence: Alapin", moves: ["e4", "c5", "c3"] },
    { eco: "B23", name: "Sicilian Defence: Closed", moves: ["e4", "c5", "Nc3"] },
    { eco: "B31", name: "Sicilian Defence: Rossolimo", moves: ["e4", "c5", "Nf3", "Nc6", "Bb5"] },
    { eco: "B21", name: "Sicilian Defence: Smith-Morra", moves: ["e4", "c5", "d4", "cxd4", "c3"] },
    { eco: "B10", name: "Caro-Kann Defence", moves: ["e4", "c6"] },
    { eco: "C00", name: "French Defence", moves: ["e4", "e6"] },
    { eco: "B07", name: "Pirc Defence", moves: ["e4", "d6", "d4", "Nf6", "Nc3"] },
    { eco: "B06", name: "Modern Defence", moves: ["e4", "g6"] },
    { eco: "B02", name: "Alekhine's Defence", moves: ["e4", "Nf6"] },
    { eco: "B01", name: "Scandinavian Defence", moves: ["e4", "d5"] },
    { eco: "D06", name: "Queen's Gambit", moves: ["d4", "d5", "c4"] },
    { eco: "D20", name: "Queen's Gambit Accepted", moves: ["d4", "d5", "c4", "dxc4"] },
    { eco: "D10", name: "Slav Defence", moves: ["d4", "d5", "c4", "c6"] },
    { eco: "D30", name: "Queen's Gambit Declined", moves: ["d4", "d5", "c4", "e6"] },
    {
      eco: "D40",
      name: "Semi-Slav Defence",
      moves: ["d4", "d5", "c4", "c6", "Nf3", "Nf6", "Nc3", "e6"]
    },
    { eco: "D02", name: "London System", moves: ["d4", "d5", "Nf3", "Nf6", "Bf4"] },
    { eco: "D03", name: "Torre Attack", moves: ["d4", "Nf6", "Nf3", "e6", "Bg5"] },
    { eco: "A45", name: "Trompowsky Attack", moves: ["d4", "Nf6", "Bg5"] },
    { eco: "E60", name: "King's Indian Defence", moves: ["d4", "Nf6", "c4", "g6"] },
    { eco: "E20", name: "Nimzo-Indian Defence", moves: ["d4", "Nf6", "c4", "e6", "Nc3", "Bb4"] },
    { eco: "D80", name: "Gr\xFCnfeld Defence", moves: ["d4", "Nf6", "c4", "g6", "Nc3", "d5"] },
    {
      eco: "E00",
      name: "Catalan Opening",
      moves: ["d4", "Nf6", "c4", "e6", "Nf3", "d5", "g3"]
    },
    { eco: "A60", name: "Benoni Defence", moves: ["d4", "Nf6", "c4", "c5"] },
    { eco: "A52", name: "Budapest Gambit", moves: ["d4", "Nf6", "c4", "e5"] },
    { eco: "A80", name: "Dutch Defence", moves: ["d4", "f5"] },
    { eco: "A10", name: "English Opening", moves: ["c4"] },
    { eco: "A04", name: "R\xE9ti Opening", moves: ["Nf3"] },
    { eco: "A02", name: "Bird's Opening", moves: ["f4"] },
    { eco: "A00", name: "Polish Opening", moves: ["b4"] },
    { eco: "A00", name: "Grob Opening", moves: ["g4"] },
    { eco: "B00", name: "Nimzowitsch-Larsen Attack", moves: ["b3"] },
    { eco: "D00", name: "Blackmar-Diemer Gambit", moves: ["d4", "d5", "e4"] }
  ];
  function matchesPrefix(line, played) {
    return played.every((san, index) => line[index] === san);
  }
  function detectOpening(moves) {
    const played = moves.map((move) => move.san);
    let best = null;
    for (const opening of OPENINGS) {
      if (opening.moves.length > played.length) continue;
      if (!matchesPrefix(opening.moves, played.slice(0, opening.moves.length))) continue;
      if (!best || opening.moves.length > best.plies) {
        best = { ...opening, plies: opening.moves.length };
      }
    }
    return best;
  }
  function openingBookSource(moves) {
    const played = moves.map((move) => move.san);
    if (played.length === 0) return null;
    for (const opening of OPENINGS) {
      if (opening.moves.length !== played.length) continue;
      if (matchesPrefix(opening.moves, played)) {
        return "".concat(opening.eco, " ").concat(opening.name);
      }
    }
    return null;
  }

  // src/classification/config.ts
  var ANALYSIS_ALGORITHM_VERSION = "4.2.0";
  var CLASSIFICATION_CONFIG = {
    /** loss < bestMax → best/excellent; < goodMax → good; etc. */
    thresholds: {
      bestMax: 5,
      excellentMax: 20,
      goodMax: 50,
      inaccuracyMax: 100,
      mistakeMax: 200
    },
    /** Mate is compared with this large scale; smaller mate distance is better. */
    mateBase: 1e5,
    /** A win is mate-for-player or at least this many centipawns. */
    winCp: 300,
    /** A position is no longer winning for the player below this cp value. */
    noWinCp: 50,
    /** Below this value the "win" became a lost position, so prefer blunder. */
    missedWinAfterMinCp: -300,
    /** Only call a best move Brilliant with a clear swing and enough depth. */
    brilliant: {
      beforeMaxCp: 50,
      beforeMinCp: -300,
      afterMinCp: 150,
      minSwingCp: 200
    },
    /** Accuracy = 100 * exp(-averageClampedLoss / accuracyScale). */
    accuracyScale: 200,
    /** Per-move clamp before averaging; mate losses use this cap. */
    accuracyLossCap: 1e3,
    /** Loss reported to the UI is capped so mate scores stay readable. */
    reportedLossCap: 2e3,
    /** Below this depth relative to the request, classification is uncertain. */
    depthTolerance: 2,
    /** Do not keep more than this many FEN cache entries in RAM. */
    fenCacheLimit: 256
  };
  var ANALYSIS_MODES = {
    fast: { depth: 8, movetime: 350, threads: 1, hash: 32 },
    deep: { depth: 14, movetime: 1200, threads: 2, hash: 64 }
  };
  function settingsForMode(mode) {
    const key = mode === "deep" ? "deep" : "fast";
    return {
      mode: key,
      ...ANALYSIS_MODES[key],
      algorithmVersion: ANALYSIS_ALGORITHM_VERSION
    };
  }
  function settingsKey(settings) {
    return [
      settings.algorithmVersion,
      settings.depth,
      settings.movetime,
      settings.threads,
      settings.hash
    ].join("|");
  }

  // src/classification/cache.ts
  function isValidFen(fen) {
    try {
      new Chess(fen);
      return true;
    } catch (e2) {
      return false;
    }
  }
  function keyFor(fen, settings, engineVersion, historyKey, gameKey) {
    return "".concat(engineVersion, "\0").concat(settingsKey(settings), "\0").concat(gameKey, "\0").concat(historyKey, "\0").concat(fen);
  }
  var FenCache = class {
    constructor(limit = CLASSIFICATION_CONFIG.fenCacheLimit) {
      __publicField(this, "limit", limit);
      __publicField(this, "entries", /* @__PURE__ */ new Map());
    }
    get(fen, settings, engineVersion, requestedDepth, historyKey = "", gameKey = "") {
      if (!isValidFen(fen)) return null;
      const key = keyFor(fen, settings, engineVersion, historyKey, gameKey);
      const entry = this.entries.get(key);
      if (!entry) return null;
      const usable = entry.fen === fen && entry.gameKey === gameKey && entry.historyKey === historyKey && entry.settingsKey === settingsKey(settings) && entry.engineVersion === engineVersion && Number.isFinite(entry.depth) && entry.depth >= requestedDepth - CLASSIFICATION_CONFIG.depthTolerance;
      if (!usable) {
        this.entries.delete(key);
        return null;
      }
      this.entries.delete(key);
      this.entries.set(key, entry);
      return entry;
    }
    set(fen, settings, engineVersion, value, historyKey = "", gameKey = "") {
      if (!isValidFen(fen) || !Number.isFinite(value.depth)) return null;
      const entry = {
        ...value,
        fen,
        gameKey,
        historyKey,
        settingsKey: settingsKey(settings),
        engineVersion,
        createdAt: Date.now()
      };
      const key = keyFor(fen, settings, engineVersion, historyKey, gameKey);
      this.entries.delete(key);
      this.entries.set(key, entry);
      while (this.entries.size > this.limit) {
        const oldest = this.entries.keys().next();
        if (oldest.done) break;
        this.entries.delete(oldest.value);
      }
      return entry;
    }
    clear() {
      this.entries.clear();
    }
    get size() {
      return this.entries.size;
    }
  };

  // src/classification/scoring.ts
  function toWhiteScore(score, sideToMove2) {
    const sign = sideToMove2 === "w" ? 1 : -1;
    return { kind: score.kind, value: score.value * sign };
  }
  function comparableWhite(score) {
    if (score.kind === "cp") return score.value;
    const magnitude = CLASSIFICATION_CONFIG.mateBase - Math.abs(score.value);
    return score.value > 0 ? magnitude : -magnitude;
  }
  function playerValue(score, color) {
    return comparableWhite(score) * (color === "w" ? 1 : -1);
  }
  function comparableForSide(score, sideToMove2) {
    return playerValue(toWhiteScore(score, sideToMove2), sideToMove2);
  }
  function centipawnLoss(bestWhite, actualWhite, color) {
    const best = playerValue(bestWhite, color);
    const actual = playerValue(actualWhite, color);
    const loss = Math.max(0, best - actual);
    if (!Number.isFinite(loss)) return CLASSIFICATION_CONFIG.reportedLossCap;
    return Math.min(CLASSIFICATION_CONFIG.reportedLossCap, Math.round(loss));
  }
  function isWinningValue(value) {
    return value >= CLASSIFICATION_CONFIG.winCp;
  }
  function isNoLongerWinning(value) {
    return value <= CLASSIFICATION_CONFIG.noWinCp;
  }
  function sameMove(uci, expected) {
    if (!uci || !expected) return false;
    const normalize2 = (move) => move.trim().toLowerCase();
    return normalize2(uci) === normalize2(expected);
  }

  // src/classification/classify.ts
  function round(value) {
    return Math.round(value);
  }
  function classifyMove(input) {
    const config = CLASSIFICATION_CONFIG;
    const beforePlayer = playerValue(input.beforeWhite, input.color);
    const afterPlayer = playerValue(input.afterWhite, input.color);
    const loss = Number.isFinite(input.cpLoss) ? input.cpLoss : centipawnLoss(input.bestWhite, input.afterWhite, input.color);
    const isBest = sameMove(input.playedMove, input.bestMove);
    const isForced = input.legalMoveCount === 1;
    const depthOk = Number.isFinite(input.depth) && input.depth >= input.requestedDepth - config.depthTolerance;
    const uncertain = (!depthOk || !input.bestMove) && !isForced;
    let quality;
    let explanation;
    if (isForced) {
      quality = "forced";
      explanation = "\u062A\u0646\u0647\u0627 \u062D\u0631\u06A9\u062A \u0642\u0627\u0646\u0648\u0646\u06CC \u062F\u0631 \u0627\u06CC\u0646 \u0645\u0648\u0642\u0639\u06CC\u062A \u0628\u0648\u062F\u061B \u0647\u06CC\u0686 \u067E\u06CC\u0634\u0646\u0647\u0627\u062F \u062F\u06CC\u06AF\u0631\u06CC \u0648\u062C\u0648\u062F \u0646\u062F\u0627\u0634\u062A.";
    } else if (typeof input.bookSource === "string" && input.bookSource.trim()) {
      quality = "book";
      explanation = "\u0627\u06CC\u0646 \u062D\u0631\u06A9\u062A \u0645\u0637\u0627\u0628\u0642 \u0645\u0646\u0628\u0639 \u0627\u0641\u062A\u062A\u0627\u062D\u06CC\u0647\u0654 ".concat(input.bookSource.trim(), " \u0627\u0633\u062A.");
    } else if (isWinningValue(beforePlayer) && isNoLongerWinning(afterPlayer) && afterPlayer >= config.missedWinAfterMinCp) {
      quality = "missed-win";
      explanation = "\u0628\u0627 \u0627\u06CC\u0646 \u062D\u0631\u06A9\u062A \u0641\u0631\u0635\u062A \u0628\u0631\u062F \u0627\u0632 \u062F\u0633\u062A \u0631\u0641\u062A\u061B \u0627\u0631\u0632\u06CC\u0627\u0628\u06CC \u0628\u0627\u0632\u06CC\u06A9\u0646 \u0627\u0632 ".concat(round(beforePlayer), " ") + "\u0628\u0647 ".concat(round(afterPlayer), " \u0633\u0627\u0646\u062A\u06CC\u067E\u0627\u0648\u0646 \u062A\u063A\u06CC\u06CC\u0631 \u06A9\u0631\u062F.");
    } else if (isBest && depthOk && beforePlayer >= config.brilliant.beforeMinCp && beforePlayer <= config.brilliant.beforeMaxCp && afterPlayer >= config.brilliant.afterMinCp && afterPlayer - beforePlayer >= config.brilliant.minSwingCp) {
      quality = "brilliant";
      explanation = "\u062D\u0631\u06A9\u062A \u0628\u0627 \u0628\u0647\u062A\u0631\u06CC\u0646 \u067E\u06CC\u0634\u0646\u0647\u0627\u062F \u0645\u0648\u062A\u0648\u0631 \u0645\u0637\u0627\u0628\u0642\u062A \u062F\u0627\u0634\u062A \u0648 \u0627\u0631\u0632\u06CC\u0627\u0628\u06CC \u0628\u0627\u0632\u06CC\u06A9\u0646 " + "".concat(round(afterPlayer - beforePlayer), " \u0633\u0627\u0646\u062A\u06CC\u067E\u0627\u0648\u0646 \u0628\u0647\u0628\u0648\u062F \u06CC\u0627\u0641\u062A\u061B ") + "\u0628\u0647\u0635\u0648\u0631\u062A \u0645\u062D\u0627\u0641\u0638\u0647\u06A9\u0627\u0631\u0627\u0646\u0647 \xAB\u062F\u0631\u062E\u0634\u0627\u0646\xBB \u062B\u0628\u062A \u0634\u062F.";
    } else if (loss < config.thresholds.bestMax && isBest) {
      quality = "best";
      explanation = "\u0627\u06CC\u0646 \u062D\u0631\u06A9\u062A \u0628\u0647\u062A\u0631\u06CC\u0646 \u0627\u0646\u062A\u062E\u0627\u0628 \u0645\u0648\u062A\u0648\u0631 \u0628\u0648\u062F.";
    } else if (loss < config.thresholds.excellentMax) {
      quality = "excellent";
      explanation = "\u0627\u06CC\u0646 \u062D\u0631\u06A9\u062A \u0639\u0627\u0644\u06CC \u0628\u0648\u062F \u0648 \u062A\u0646\u0647\u0627 ".concat(round(loss), " \u0633\u0627\u0646\u062A\u06CC\u067E\u0627\u0648\u0646 \u0628\u0627 \u0628\u0647\u062A\u0631\u06CC\u0646 \u0627\u062F\u0627\u0645\u0647 \u0641\u0627\u0635\u0644\u0647 \u062F\u0627\u0634\u062A.");
    } else if (loss < config.thresholds.goodMax) {
      quality = "good";
      explanation = "\u0627\u06CC\u0646 \u062D\u0631\u06A9\u062A \u062E\u0648\u0628 \u0628\u0648\u062F (".concat(round(loss), " \u0633\u0627\u0646\u062A\u06CC\u067E\u0627\u0648\u0646 \u0641\u0627\u0635\u0644\u0647 \u0627\u0632 \u0628\u0647\u062A\u0631\u06CC\u0646 \u0627\u062F\u0627\u0645\u0647).");
    } else if (loss < config.thresholds.inaccuracyMax) {
      quality = "inaccuracy";
      explanation = "\u0627\u06CC\u0646 \u062D\u0631\u06A9\u062A \u0646\u0627\u062F\u0642\u06CC\u0642 \u0628\u0648\u062F \u0648 ".concat(round(loss), " \u0633\u0627\u0646\u062A\u06CC\u067E\u0627\u0648\u0646 \u0627\u0632 \u0628\u0631\u062A\u0631\u06CC \u0628\u0627\u0632\u06CC\u06A9\u0646 \u06A9\u0627\u0633\u062A.");
    } else if (loss < config.thresholds.mistakeMax) {
      quality = "mistake";
      explanation = "\u0627\u06CC\u0646 \u062D\u0631\u06A9\u062A \u0627\u0634\u062A\u0628\u0627\u0647 \u0628\u0648\u062F \u0648 ".concat(round(loss), " \u0633\u0627\u0646\u062A\u06CC\u067E\u0627\u0648\u0646 \u0627\u0632 \u062F\u06CC\u062F \u0628\u0627\u0632\u06CC\u06A9\u0646 \u0627\u0632 \u062F\u0633\u062A \u0631\u0641\u062A.");
    } else {
      quality = "blunder";
      explanation = "\u0627\u06CC\u0646 \u062D\u0631\u06A9\u062A \u0627\u0634\u062A\u0628\u0627\u0647 \u0628\u0632\u0631\u06AF \u0628\u0648\u062F \u0648 ".concat(round(loss), " \u0633\u0627\u0646\u062A\u06CC\u067E\u0627\u0648\u0646 \u0627\u0632 \u0628\u0631\u062A\u0631\u06CC \u0628\u0627\u0632\u06CC\u06A9\u0646 \u0627\u0632 \u062F\u0633\u062A \u0631\u0641\u062A.");
    }
    const notes = [];
    if (!depthOk && !isForced) {
      notes.push("\u0639\u0645\u0642 \u062A\u062D\u0644\u06CC\u0644 \u06A9\u0645\u062A\u0631 \u0627\u0632 \u062D\u062F \u0627\u0646\u062A\u0638\u0627\u0631 \u0628\u0648\u062F\u061B \u062F\u0633\u062A\u0647\u0628\u0646\u062F\u06CC \u0645\u0648\u0642\u062A \u0627\u0633\u062A.");
    }
    if (!input.bestMove && !isForced) {
      notes.push("\u067E\u0627\u0633\u062E bestmove \u0627\u0632 \u0645\u0648\u062A\u0648\u0631 \u062F\u0631\u06CC\u0627\u0641\u062A \u0646\u0634\u062F\u061B \u062F\u0633\u062A\u0647\u0628\u0646\u062F\u06CC \u0641\u0642\u0637 \u0628\u0631\u0627\u0633\u0627\u0633 \u0627\u0631\u0632\u06CC\u0627\u0628\u06CC \u0645\u0648\u062C\u0648\u062F \u0627\u0633\u062A.");
    }
    if (notes.length > 0) explanation = "".concat(notes.join(" "), " ").concat(explanation);
    return { quality, uncertain, explanation };
  }

  // src/classification/summary.ts
  function count(moves, qualities) {
    const wanted = new Set(qualities);
    return moves.filter((move) => wanted.has(move.quality)).length;
  }
  function accuracyFor(moves, color) {
    const own = moves.filter((move) => move.color === color);
    if (own.length === 0) return 100;
    const total = own.reduce((sum, move) => {
      const loss = Number.isFinite(move.cpLoss) ? Math.max(0, move.cpLoss) : CLASSIFICATION_CONFIG.reportedLossCap;
      return sum + Math.min(CLASSIFICATION_CONFIG.accuracyLossCap, loss);
    }, 0);
    const average = total / own.length;
    const accuracy = 100 * Math.exp(-average / CLASSIFICATION_CONFIG.accuracyScale);
    return Math.round(Math.max(0, Math.min(100, accuracy)) * 10) / 10;
  }
  function summarizeMoves(moves) {
    return {
      analyzedMoves: moves.length,
      bestOrExcellent: count(moves, ["brilliant", "best", "excellent"]),
      good: count(moves, ["good"]),
      inaccuracies: count(moves, ["inaccuracy"]),
      mistakes: count(moves, ["mistake"]),
      blunders: count(moves, ["blunder"]),
      missedWins: count(moves, ["missed-win"]),
      accuracyWhite: accuracyFor(moves, "w"),
      accuracyBlack: accuracyFor(moves, "b")
    };
  }

  // src/storage/analysisRecord.ts
  var AnalysisConflictError = class extends Error {
    constructor() {
      super("\u062A\u062D\u0644\u06CC\u0644 \u062C\u062F\u06CC\u062F\u062A\u0631 \u062F\u06CC\u06AF\u0631\u06CC \u0628\u0631\u0627\u06CC \u0627\u06CC\u0646 \u0628\u0627\u0632\u06CC \u0630\u062E\u06CC\u0631\u0647 \u0634\u062F\u0647 \u0627\u0633\u062A.");
      this.name = "AnalysisConflictError";
    }
  };
  var MISMATCH_MESSAGES = {
    signature: "\u0646\u062A\u06CC\u062C\u0647 \u062A\u062D\u0644\u06CC\u0644 \u0645\u0631\u0628\u0648\u0637 \u0628\u0647 \u0645\u062D\u062A\u0648\u0627\u06CC \u062F\u06CC\u06AF\u0631\u06CC \u0627\u0632 \u0627\u06CC\u0646 \u0628\u0627\u0632\u06CC \u0627\u0633\u062A.",
    settings: "\u0646\u062A\u06CC\u062C\u0647 \u062A\u062D\u0644\u06CC\u0644 \u0628\u0627 \u062A\u0646\u0638\u06CC\u0645\u0627\u062A \u062F\u06CC\u06AF\u0631\u06CC \u0627\u06CC\u062C\u0627\u062F \u0634\u062F\u0647 \u0627\u0633\u062A.",
    engineVersion: "\u0646\u062A\u06CC\u062C\u0647 \u062A\u062D\u0644\u06CC\u0644 \u0628\u0627 \u0646\u0633\u062E\u0647 \u062F\u06CC\u06AF\u0631\u06CC \u0627\u0632 \u0645\u0648\u062A\u0648\u0631 \u0627\u06CC\u062C\u0627\u062F \u0634\u062F\u0647 \u0627\u0633\u062A."
  };
  var AnalysisMismatchError = class extends Error {
    constructor(reason, message2 = MISMATCH_MESSAGES[reason]) {
      super(message2);
      __publicField(this, "reason", reason);
      this.name = "AnalysisMismatchError";
    }
  };
  function analysisMismatchReason(stored, expectedSignature, expectedSettings, expectedEngineVersion) {
    if (stored.gameSignature !== expectedSignature) return "signature";
    if (settingsKey(stored.settings) !== settingsKey(expectedSettings)) return "settings";
    if (stored.engineVersion !== expectedEngineVersion) return "engineVersion";
    return null;
  }

  // src/storage/memoryStorage.ts
  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }
  var MemoryAnalysisStore = class {
    constructor() {
      __publicField(this, "records", /* @__PURE__ */ new Map());
    }
    async save(record2) {
      const existing = this.records.get(record2.gameId);
      if (existing && Date.parse(existing.createdAt) > Date.parse(record2.createdAt)) {
        throw new AnalysisConflictError();
      }
      this.records.set(record2.gameId, clone(record2));
      return clone(record2);
    }
    async get(gameId) {
      const record2 = this.records.get(gameId);
      return record2 ? clone(record2) : null;
    }
    async delete(gameId) {
      return this.records.delete(gameId);
    }
    async clear() {
      this.records.clear();
    }
  };

  // src/storage/pgn.ts
  var PgnValidationError = class extends Error {
    constructor(message2) {
      super(message2);
      this.name = "PgnValidationError";
    }
  };
  var ALLOWED_RESULTS = /* @__PURE__ */ new Set(["*", "1-0", "0-1", "1/2-1/2"]);
  function message(error) {
    return error instanceof Error ? error.message : String(error);
  }
  function todayAsPgnDate() {
    return (/* @__PURE__ */ new Date()).toISOString().slice(0, 10).replace(/-/g, ".");
  }
  function clean(value) {
    return typeof value === "string" ? value.trim() : "";
  }
  function normalizeResult(value, strict) {
    const result = clean(value);
    if (!result || result === "?") return "*";
    if (ALLOWED_RESULTS.has(result)) return result;
    if (strict) {
      throw new PgnValidationError(
        "\u0646\u062A\u06CC\u062C\u0647 \u0628\u0627\u0632\u06CC \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A. \u06CC\u06A9\u06CC \u0627\u0632 \u0645\u0642\u0627\u062F\u06CC\u0631 1-0\u060C 0-1\u060C 1/2-1/2 \u06CC\u0627 * \u0627\u0646\u062A\u062E\u0627\u0628 \u06A9\u0646\u06CC\u062F."
      );
    }
    return "*";
  }
  function parsePgn(pgn2) {
    if (typeof pgn2 !== "string" || !pgn2.trim()) {
      throw new PgnValidationError("\u0641\u0627\u06CC\u0644 PGN \u062E\u0627\u0644\u06CC \u0627\u0633\u062A.");
    }
    const game2 = new ChessGame();
    try {
      game2.importPgn(pgn2);
    } catch (error) {
      throw new PgnValidationError(
        "PGN \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A \u0648 \u0642\u0627\u0628\u0644 \u062B\u0628\u062A \u0646\u06CC\u0633\u062A. ".concat(message(error))
      );
    }
    if (game2.getHistory().length === 0) {
      throw new PgnValidationError("PGN \u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A \u0627\u0645\u0627 \u0647\u06CC\u0686 \u062D\u0631\u06A9\u062A\u06CC \u0646\u062F\u0627\u0631\u062F.");
    }
    return game2;
  }
  function validateResult(result) {
    return normalizeResult(result, true);
  }
  function payloadFromGame(game2, overrides = {}, strictResult = false) {
    const original = game2.getHeaders();
    const date = clean(overrides.date) || original.Date || todayAsPgnDate();
    const fields = {
      Event: clean(overrides.event) || original.Event || "ChessCraftix",
      Site: clean(overrides.site) || original.Site || "Offline",
      Date: date === "????.??.??" ? todayAsPgnDate() : date,
      White: clean(overrides.white) || original.White || "?",
      Black: clean(overrides.black) || original.Black || "?",
      Result: normalizeResult(
        overrides.result === void 0 ? original.Result : overrides.result,
        strictResult
      )
    };
    for (const [key, value] of Object.entries(fields)) {
      game2.setHeader(key, value);
    }
    const moves = game2.getHistory();
    return {
      pgn: game2.exportFullPgn(),
      fen: game2.getFen(),
      startFen: game2.snapshot().startFen,
      moves,
      headers: game2.getHeaders(),
      white: fields.White,
      black: fields.Black,
      result: fields.Result,
      moveCount: moves.length
    };
  }
  function payloadFromPgn(pgn2) {
    return payloadFromGame(parsePgn(pgn2));
  }
  function sameMoves(a2, b2) {
    if (a2.length !== b2.length) return false;
    return a2.every((move, index) => {
      var _a, _b;
      const other = b2[index];
      return other !== void 0 && move.uci === other.uci && move.from === other.from && move.to === other.to && ((_a = move.promotion) != null ? _a : "") === ((_b = other.promotion) != null ? _b : "");
    });
  }

  // src/server/gameAnalysisService.ts
  function clamp2(value, fallback, min, max) {
    const n2 = Number(value);
    if (!Number.isFinite(n2)) return fallback;
    return Math.max(min, Math.min(max, Math.round(n2)));
  }
  function sideToMove(fen) {
    return new Chess(fen).turn();
  }
  function errorMessage2(error) {
    return error instanceof Error ? error.message : String(error);
  }
  function historyKeyOf(positionCommand) {
    const marker = " moves ";
    const index = positionCommand.indexOf(marker);
    return index >= 0 ? positionCommand.slice(index + marker.length) : "";
  }
  function analysisKeyOf(gameId, signature) {
    return "".concat(gameId != null ? gameId : "", "\0").concat(signature != null ? signature : "");
  }
  var EMPTY_PROGRESS = {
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
  var GameAnalysisService = class {
    constructor(analysis2, store = new MemoryAnalysisStore(), cache = new FenCache()) {
      __publicField(this, "analysis", analysis2);
      __publicField(this, "store", store);
      __publicField(this, "cache", cache);
      __publicField(this, "progress", { ...EMPTY_PROGRESS });
      __publicField(this, "jobId", null);
      __publicField(this, "cancelled", false);
      __publicField(this, "currentGameId", null);
      /** Optional server-side guard: the saved game must still match the job. */
      __publicField(this, "gameVerifier", null);
    }
    /** Wired by the server to GameStore; never supplied by a client. */
    setGameVerifier(verifier) {
      this.gameVerifier = verifier;
    }
    status() {
      return { ...this.progress };
    }
    async start(input) {
      var _a, _b;
      let game2;
      try {
        game2 = parsePgn(input.pgn);
      } catch (error) {
        return { ok: false, error: errorMessage2(error) };
      }
      const moves = game2.getHistory();
      if (moves.length === 0) {
        return { ok: false, error: "\u0627\u06CC\u0646 \u0628\u0627\u0632\u06CC \u0647\u06CC\u0686 \u062D\u0631\u06A9\u062A\u06CC \u0628\u0631\u0627\u06CC \u062A\u062D\u0644\u06CC\u0644 \u0646\u062F\u0627\u0631\u062F." };
      }
      let settings;
      try {
        settings = this.resolveSettings(input);
      } catch (error) {
        return { ok: false, error: errorMessage2(error) };
      }
      if (this.progress.active) {
        this.cancelled = true;
        try {
          await this.analysis.stop();
        } catch (e2) {
        }
      }
      const jobId = randomId();
      this.jobId = jobId;
      this.cancelled = false;
      this.currentGameId = (_a = input.gameId) != null ? _a : null;
      this.progress = {
        jobId,
        active: true,
        processed: 0,
        total: moves.length,
        cancelled: false,
        done: false,
        saved: false,
        error: null,
        result: null
      };
      void this.run(jobId, game2, moves, settings, (_b = input.gameId) != null ? _b : null, input.gameSignature);
      return { ok: true, jobId, settings };
    }
    /** Cancel the active job. A gameId limits cancellation to that game. */
    async stop(gameId) {
      if (gameId && this.currentGameId !== gameId) return false;
      if (!this.progress.active) return false;
      this.cancelled = true;
      this.cache.clear();
      this.progress = {
        ...this.progress,
        active: false,
        cancelled: true,
        done: false,
        saved: false,
        result: null
      };
      try {
        await this.analysis.stop();
      } catch (e2) {
      }
      return true;
    }
    /** Used when a saved game is deleted or the UI switches games. */
    clear(gameId) {
      if (gameId && this.currentGameId !== gameId) return;
      this.cancelled = true;
      this.jobId = null;
      this.currentGameId = null;
      this.cache.clear();
      this.progress = { ...EMPTY_PROGRESS };
    }
    async loadForGame(gameId, gameSignature, settings) {
      const stored = await this.store.get(gameId);
      if (!stored) {
        throw new Error("\u062A\u062D\u0644\u06CC\u0644 \u0630\u062E\u06CC\u0631\u0647\u0627\u06CC \u0628\u0631\u0627\u06CC \u0627\u06CC\u0646 \u0628\u0627\u0632\u06CC \u06CC\u0627\u0641\u062A \u0646\u0634\u062F.");
      }
      const version = await this.analysis.engineVersion();
      const reason = analysisMismatchReason(
        stored,
        gameSignature,
        settings != null ? settings : stored.settings,
        version
      );
      if (reason) throw new AnalysisMismatchError(reason);
      return stored;
    }
    resolveSettings(input) {
      var _a;
      const base = settingsForMode(input.mode);
      const override = (_a = input.settings) != null ? _a : {};
      return {
        mode: base.mode,
        algorithmVersion: base.algorithmVersion,
        depth: clamp2(override.depth, base.depth, 1, 40),
        movetime: clamp2(override.movetime, base.movetime, 300, 3e3),
        threads: clamp2(override.threads, base.threads, 1, 4),
        hash: clamp2(override.hash, base.hash, 16, 256)
      };
    }
    isCurrent(jobId) {
      return this.jobId === jobId && !this.cancelled;
    }
    async evaluate(position, settings, engineVersion, gameKey) {
      const historyKey = historyKeyOf(position.uciPositionCommand);
      const cached = this.cache.get(
        position.fen,
        settings,
        engineVersion,
        settings.depth,
        historyKey,
        gameKey
      );
      if (cached) return cached;
      const result = await this.analysis.analyzeExact({
        positionCommand: position.uciPositionCommand,
        fen: position.fen,
        depth: settings.depth,
        movetime: settings.movetime,
        threads: settings.threads,
        hash: settings.hash
      });
      const line = result.lines[0];
      if (!line) {
        throw new Error("\u0645\u0648\u062A\u0648\u0631 \u0647\u06CC\u0686 \u0627\u0631\u0632\u06CC\u0627\u0628\u06CC \u0645\u0639\u062A\u0628\u0631\u06CC \u0628\u0631\u0627\u06CC \u0627\u06CC\u0646 \u0645\u0648\u0642\u0639\u06CC\u062A \u0627\u0631\u0633\u0627\u0644 \u0646\u06A9\u0631\u062F.");
      }
      const stored = this.cache.set(
        position.fen,
        settings,
        engineVersion,
        {
          score: line.score,
          bestmove: result.bestmove,
          pv: line.pv,
          depth: result.depth,
          elapsedMs: result.elapsedMs
        },
        historyKey,
        gameKey
      );
      if (!stored) {
        throw new Error("FEN \u062A\u062D\u0644\u06CC\u0644 \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0628\u0648\u062F.");
      }
      return stored;
    }
    async run(jobId, game2, moves, settings, gameId, gameSignature) {
      var _a;
      try {
        const engineVersion = await this.analysis.engineVersion();
        if (!this.isCurrent(jobId)) return;
        this.cache.clear();
        let saved = false;
        let saveError = null;
        const gameKey = analysisKeyOf(gameId, gameSignature);
        const analyses = [];
        for (let i2 = 0; i2 < moves.length; i2++) {
          if (!this.isCurrent(jobId)) return;
          const move = moves[i2];
          game2.goToPly(i2);
          const before = await this.evaluate(
            game2.getEnginePosition(),
            settings,
            engineVersion,
            gameKey
          );
          const beforeFen = before.fen;
          const legalMoveCount = game2.snapshot().legalMoves.length;
          if (!this.isCurrent(jobId)) return;
          game2.goToPly(i2 + 1);
          const after = await this.evaluate(
            game2.getEnginePosition(),
            settings,
            engineVersion,
            gameKey
          );
          if (!this.isCurrent(jobId)) return;
          const beforeWhite = toWhiteScore(
            before.score,
            sideToMove(beforeFen)
          );
          const afterWhite = toWhiteScore(after.score, sideToMove(after.fen));
          const loss = centipawnLoss(beforeWhite, afterWhite, move.color);
          const pv = before.bestmove && before.pv[0] !== before.bestmove ? [before.bestmove, ...before.pv] : before.pv;
          const depth = Math.min(before.depth, after.depth);
          const classification = classifyMove({
            color: move.color,
            beforeWhite,
            afterWhite,
            bestWhite: beforeWhite,
            cpLoss: loss,
            bestMove: before.bestmove,
            playedMove: move.uci,
            legalMoveCount,
            depth,
            requestedDepth: settings.depth,
            // A local named line only, never an invented ECO guess.
            bookSource: (_a = openingBookSource(moves.slice(0, i2 + 1))) != null ? _a : void 0
          });
          analyses.push({
            ply: i2 + 1,
            moveNumber: Math.floor(i2 / 2) + 1,
            color: move.color,
            san: move.san,
            uci: move.uci,
            beforeFen,
            afterFen: move.fen,
            beforeWhite,
            afterWhite,
            bestWhite: beforeWhite,
            bestMove: before.bestmove,
            bestPv: pv,
            cpLoss: loss,
            quality: classification.quality,
            uncertain: classification.uncertain,
            depth,
            elapsedMs: before.elapsedMs + after.elapsedMs,
            explanation: classification.explanation,
            legalMoveCount
          });
          this.progress = {
            ...this.progress,
            processed: i2 + 1
          };
        }
        if (analyses.length !== moves.length) {
          throw new Error("\u062A\u062D\u0644\u06CC\u0644 \u0628\u0627\u0632\u06CC \u06A9\u0627\u0645\u0644 \u0646\u0634\u062F\u061B \u0646\u062A\u06CC\u062C\u0647\u0627\u06CC \u062B\u0628\u062A \u0646\u0634\u062F.");
        }
        const result = {
          gameId,
          settings,
          engineVersion,
          moves: analyses,
          summary: summarizeMoves(analyses),
          createdAt: (/* @__PURE__ */ new Date()).toISOString()
        };
        if (gameId && gameSignature) {
          const record2 = {
            ...result,
            gameId,
            gameSignature
          };
          const stillCurrent = this.gameVerifier ? await this.gameVerifier(gameId, gameSignature) : true;
          if (!this.isCurrent(jobId)) return;
          if (!stillCurrent) {
            saveError = "\u0628\u0627\u0632\u06CC \u062F\u0631 \u062D\u06CC\u0646 \u062A\u062D\u0644\u06CC\u0644 \u062A\u063A\u06CC\u06CC\u0631 \u06A9\u0631\u062F\u061B \u0646\u062A\u06CC\u062C\u0647 \u0642\u062F\u06CC\u0645\u06CC \u0630\u062E\u06CC\u0631\u0647 \u0646\u0634\u062F.";
          } else {
            try {
              if (!this.isCurrent(jobId)) return;
              await this.store.save(record2);
              saved = true;
            } catch (error) {
              if (!this.isCurrent(jobId)) return;
              saveError = "\u0646\u062A\u06CC\u062C\u0647 \u062A\u062D\u0644\u06CC\u0644 \u0630\u062E\u06CC\u0631\u0647 \u0646\u0634\u062F: ".concat(errorMessage2(error));
            }
          }
        }
        if (!this.isCurrent(jobId)) return;
        this.progress = {
          ...this.progress,
          active: false,
          done: true,
          saved,
          error: saveError,
          result
        };
      } catch (error) {
        if (!this.isCurrent(jobId)) return;
        this.progress = {
          ...this.progress,
          active: false,
          done: false,
          saved: false,
          error: errorMessage2(error),
          result: null
        };
      }
    }
  };

  // src/shared/playStrength.ts
  var PLAY_LEVEL_MIN = 400;
  var PLAY_LEVEL_MAX = 3150;
  var PLAY_LEVEL_STEP = 50;
  var PLAY_MULTIPV = 16;
  var PLAY_LEVELS = Array.from(
    { length: (PLAY_LEVEL_MAX - PLAY_LEVEL_MIN) / PLAY_LEVEL_STEP + 1 },
    (_2, index) => PLAY_LEVEL_MIN + index * PLAY_LEVEL_STEP
  );
  function isPlayLevel(value) {
    return value === "max" || typeof value === "number" && Number.isInteger(value) && value >= PLAY_LEVEL_MIN && value <= PLAY_LEVEL_MAX && (value - PLAY_LEVEL_MIN) % PLAY_LEVEL_STEP === 0;
  }
  function targetProbability(level) {
    return 0.08 + 0.9 / (1 + 10 ** ((1800 - level) / 500));
  }
  function normalizedTarget(level, candidateCount = PLAY_MULTIPV) {
    const n2 = Math.max(2, candidateCount);
    const uniform = 1 / n2;
    const canonicalUniform = 1 / PLAY_MULTIPV;
    const q2 = Math.max(
      0,
      Math.min(1, (targetProbability(level) - canonicalUniform) / (1 - canonicalUniform))
    );
    return uniform + q2 * (1 - uniform);
  }
  function probabilityOfBest(deltas, temperature) {
    let total = 0;
    for (const delta of deltas) total += Math.exp(-delta / temperature);
    return 1 / total;
  }
  function solveTemperatureForDeltas(deltas, wanted) {
    let low = 0.01;
    let high = 1e5;
    for (let iteration = 0; iteration < 200; iteration++) {
      const middle = (low + high) / 2;
      if (probabilityOfBest(deltas, middle) > wanted) low = middle;
      else high = middle;
    }
    return Math.sqrt(low * high);
  }
  function candidateValue(score, sideToMove2) {
    return comparableForSide(score, sideToMove2);
  }
  function isPlayCandidate(candidate) {
    return typeof candidate.uci === "string" && /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(candidate.uci) && Array.isArray(candidate.pv) && candidate.pv.length > 0 && Number.isFinite(candidateValue(candidate.score, "w")) && Number.isInteger(candidate.multipv);
  }
  function selectPlayMove(candidates, level, sideToMove2, bestmove, random = Math.random) {
    const clean2 = candidates.filter(isPlayCandidate);
    if (clean2.length === 0) return null;
    if (level === "max") {
      if (!bestmove) return null;
      const byUci = new Map(clean2.map((item) => [item.uci, item]));
      const chosenCandidate = byUci.get(bestmove);
      const ranked = clean2.map((item) => ({
        ...item,
        value: candidateValue(item.score, sideToMove2),
        weight: 0
      })).sort((a2, b2) => b2.value - a2.value);
      const rest2 = ranked.filter((item) => item.uci !== bestmove);
      const first = chosenCandidate ? [
        {
          ...chosenCandidate,
          value: candidateValue(chosenCandidate.score, sideToMove2),
          weight: 1
        }
      ] : [];
      const ordered2 = [...first, ...rest2].slice(0, 3);
      return {
        chosen: bestmove,
        ranked: ordered2,
        arrows: [bestmove, ...rest2.map((item) => item.uci)].slice(0, 3),
        pBestActual: chosenCandidate ? 1 : 0,
        temperature: null
      };
    }
    const valued = clean2.map((item) => ({
      ...item,
      value: candidateValue(item.score, sideToMove2),
      weight: 0
    })).sort((a2, b2) => b2.value - a2.value);
    const top = valued[0].value;
    const deltas = valued.map(
      (item) => Math.max(0, Math.min(2e3, top - item.value))
    );
    const effectiveTemperature = solveTemperatureForDeltas(
      deltas,
      normalizedTarget(level, clean2.length)
    );
    const weights = deltas.map((delta) => Math.exp(-delta / effectiveTemperature));
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    valued.forEach((item, index) => {
      item.weight = weights[index] / total;
    });
    let roll = Math.min(0.999999, Math.max(0, random())) * total;
    let chosenIndex = valued.length - 1;
    for (let index = 0; index < valued.length; index++) {
      roll -= weights[index];
      if (roll <= 0) {
        chosenIndex = index;
        break;
      }
    }
    const chosen = valued[chosenIndex];
    const rest = valued.filter((item) => item.uci !== chosen.uci);
    const ordered = [chosen, ...rest].slice(0, 3);
    return {
      chosen: chosen.uci,
      ranked: ordered,
      arrows: ordered.map((item) => item.uci),
      pBestActual: valued[0].weight,
      temperature: effectiveTemperature
    };
  }
  function shouldShowPlayArrows(options) {
    if (!options.playEnabled || !options.showArrows && !options.hint || options.autoApply || !options.hasArrows) {
      return false;
    }
    return options.mode === "pvp" || options.turn === options.humanColor;
  }

  // src/server/playService.ts
  var EMPTY_STATUS = {
    jobId: null,
    active: false,
    processed: 0,
    total: 0,
    cancelled: false,
    done: false,
    stable: false,
    error: null,
    result: null
  };
  var MIN_COMPLETE_BATCHES = 8;
  var STABLE_BATCHES = 3;
  var DEFAULT_SAFETY_MS = 1e4;
  function errorMessage3(error) {
    return error instanceof Error ? error.message : String(error);
  }
  function positionFrom(input) {
    var _a;
    const fen = validateFenInput(input.fen);
    const chess = new Chess(fen);
    const moves = validateMoveListInput((_a = input.moves) != null ? _a : [], fen);
    for (const uci of moves) {
      chess.move({
        from: uci.slice(0, 2),
        to: uci.slice(2, 4),
        promotion: uci.length === 5 ? uci[4] : void 0
      });
    }
    const legalCount = chess.moves({ verbose: true }).length;
    if (legalCount === 0) {
      throw new Error("\u0647\u06CC\u0686 \u062D\u0631\u06A9\u062A \u0642\u0627\u0646\u0648\u0646\u06CC \u062F\u0631 \u0627\u06CC\u0646 \u0645\u0648\u0642\u0639\u06CC\u062A \u0648\u062C\u0648\u062F \u0646\u062F\u0627\u0631\u062F.");
    }
    const tail = moves.length > 0 ? " moves ".concat(moves.join(" ")) : "";
    return {
      currentFen: chess.fen(),
      moves,
      command: "position fen ".concat(fen).concat(tail),
      sideToMove: chess.turn(),
      legalCount
    };
  }
  var PlayService = class {
    constructor(analysis2, safetyMs = DEFAULT_SAFETY_MS) {
      __publicField(this, "analysis", analysis2);
      __publicField(this, "safetyMs", safetyMs);
      __publicField(this, "status", { ...EMPTY_STATUS });
      __publicField(this, "jobId", null);
      __publicField(this, "cancelled", false);
      /** The converged best move; lower ranks are allowed to reorder. */
      __publicField(this, "lastBest", null);
      __publicField(this, "stableStreak", 0);
    }
    getStatus() {
      return { ...this.status };
    }
    async start(input) {
      var _a;
      if (!isPlayLevel(input.level)) {
        return { ok: false, error: "\u0633\u0637\u062D \u0642\u062F\u0631\u062A \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A." };
      }
      if (this.status.active) await this.stop();
      let position;
      try {
        position = positionFrom(input);
      } catch (error) {
        return { ok: false, error: errorMessage3(error) };
      }
      await this.analysis.stop();
      const jobId = "".concat(Date.now(), "-").concat(Math.random().toString(36).slice(2));
      this.jobId = jobId;
      this.cancelled = false;
      this.lastBest = null;
      this.stableStreak = 0;
      this.status = {
        jobId,
        active: true,
        processed: 0,
        total: MIN_COMPLETE_BATCHES,
        cancelled: false,
        done: false,
        stable: false,
        error: null,
        result: null
      };
      const multipv = Math.min(PLAY_MULTIPV, position.legalCount);
      const search = this.analysis.playSearch({
        positionCommand: position.command,
        fen: position.currentFen,
        multipv,
        safetyMs: (_a = input.safetyMs) != null ? _a : this.safetyMs,
        onCompleteBatch: (batch) => {
          var _a2;
          if (this.jobId !== jobId || this.cancelled) return false;
          const processed = this.status.processed + 1;
          const top = [...batch].sort(
            (a2, b2) => this.scoreNumber(b2, position.sideToMove) - this.scoreNumber(a2, position.sideToMove) || b2.depth - a2.depth
          ).slice(0, 3).map((item) => {
            var _a3;
            return (_a3 = item.pv[0]) != null ? _a3 : "";
          }).filter((uci) => uci.length > 0);
          const best = (_a2 = top[0]) != null ? _a2 : "";
          if (best && best === this.lastBest) {
            this.stableStreak++;
          } else {
            this.stableStreak = 1;
            this.lastBest = best || null;
          }
          this.status = {
            ...this.status,
            processed,
            result: {
              chosen: null,
              arrows: top,
              stable: false,
              pBestActual: null,
              temperature: null,
              level: input.level,
              bestmove: null,
              iterations: processed,
              error: null,
              safetyStopped: false
            }
          };
          return processed >= MIN_COMPLETE_BATCHES && this.stableStreak >= STABLE_BATCHES;
        }
      });
      void search.then(
        (response) => {
          if (this.jobId === jobId) void this.finish(position, input.level, response);
        },
        (error) => {
          if (this.jobId === jobId) this.fail(errorMessage3(error));
        }
      );
      return { ok: true, jobId };
    }
    /**
     * Ranking-only number, never a displayed score. Delegates to the single
     * sign-preserving conversion so a losing mate cannot outrank a winning one.
     */
    scoreNumber(line, sideToMove2) {
      return comparableForSide(line.score, sideToMove2);
    }
    async stop() {
      if (!this.status.active) return false;
      this.cancelled = true;
      this.status = {
        ...this.status,
        active: false,
        cancelled: true,
        done: false,
        stable: false,
        result: null
      };
      await this.analysis.stop();
      return true;
    }
    fail(message2) {
      this.status = {
        ...this.status,
        active: false,
        done: true,
        stable: false,
        error: message2,
        result: {
          chosen: null,
          arrows: [],
          stable: false,
          pBestActual: null,
          temperature: null,
          level: "max",
          bestmove: null,
          iterations: this.status.processed,
          error: message2,
          safetyStopped: false
        }
      };
    }
    async finish(position, level, response) {
      var _a, _b, _c, _d;
      let selection = null;
      let finalError = response.lines.length > 0 ? null : "\u0647\u06CC\u0686 \u0628\u0633\u062A\u0647\u0654 \u06A9\u0627\u0645\u0644 \u062A\u062D\u0644\u06CC\u0644 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F.";
      if (!finalError) {
        const candidates = response.lines.map((item) => {
          var _a2;
          return {
            uci: (_a2 = item.pv[0]) != null ? _a2 : "",
            score: item.score,
            pv: item.pv,
            multipv: item.multipv
          };
        });
        selection = selectPlayMove(
          candidates,
          level,
          position.sideToMove,
          response.bestmove
        );
        if (!selection) finalError = "\u0647\u06CC\u0686 \u06A9\u0627\u0646\u062F\u06CC\u062F\u0627\u06CC \u0642\u0627\u0646\u0648\u0646\u06CC \u0645\u0639\u062A\u0628\u0631\u06CC \u06CC\u0627\u0641\u062A \u0646\u0634\u062F.";
      }
      if (selection) {
        try {
          const chess = new Chess(position.currentFen);
          const uci = selection.chosen;
          chess.move({
            from: uci.slice(0, 2),
            to: uci.slice(2, 4),
            promotion: uci.length === 5 ? uci[4] : void 0
          });
        } catch (e2) {
          finalError = "\u062D\u0631\u06A9\u062A \u0627\u0646\u062A\u062E\u0627\u0628\u0634\u062F\u0647 \u0642\u0627\u0646\u0648\u0646\u06CC \u0646\u0628\u0648\u062F\u061B \u0627\u062C\u0631\u0627 \u0646\u0634\u062F.";
          selection = null;
        }
      }
      this.status = {
        ...this.status,
        active: false,
        done: true,
        stable: response.stable && !this.cancelled,
        error: finalError,
        result: {
          chosen: (_a = selection == null ? void 0 : selection.chosen) != null ? _a : null,
          arrows: (_b = selection == null ? void 0 : selection.arrows) != null ? _b : [],
          stable: response.stable && !this.cancelled,
          pBestActual: (_c = selection == null ? void 0 : selection.pBestActual) != null ? _c : null,
          temperature: (_d = selection == null ? void 0 : selection.temperature) != null ? _d : null,
          level,
          bestmove: response.bestmove,
          iterations: response.iterations,
          error: finalError,
          safetyStopped: response.safetyStopped
        }
      };
    }
    /** No engine to close: the shared AnalysisService owns it. */
    async close() {
      if (this.status.active) await this.stop();
      this.status = { ...EMPTY_STATUS };
      this.jobId = null;
      this.cancelled = false;
      this.lastBest = null;
      this.stableStreak = 0;
    }
  };

  // src/engine/tauriEngineTransport.ts
  var EVENTS = {
    line: "engine://line",
    stderr: "engine://stderr",
    exit: "engine://exit"
  };
  function isLinePayload(value) {
    if (typeof value !== "object" || value === null) return false;
    const payload = value;
    return typeof payload.id === "number" && typeof payload.line === "string";
  }
  function isSameEngine(value, id) {
    return typeof value === "object" && value !== null && value.id === id;
  }
  function createTauriEngineTransport(path, handlers, bridge) {
    let id = null;
    let killed = false;
    const pending = [];
    const unlisteners = [];
    let settleExit = () => {
    };
    const exited = new Promise((resolve) => {
      settleExit = resolve;
    });
    const cleanup = () => {
      while (unlisteners.length > 0) {
        const unlisten = unlisteners.pop();
        try {
          unlisten == null ? void 0 : unlisten();
        } catch (e2) {
        }
      }
      settleExit();
    };
    const writeNow = (command) => bridge.invoke("engine_write", { id, command }).catch((error) => {
      handlers.onError(error instanceof Error ? error : new Error(String(error)));
    });
    const ready = (async () => {
      try {
        unlisteners.push(
          await bridge.listen(EVENTS.line, (event) => {
            if (id !== null && isSameEngine(event.payload, id) && isLinePayload(event.payload)) {
              handlers.onLine(event.payload.line);
            }
          })
        );
        unlisteners.push(
          await bridge.listen(EVENTS.stderr, (event) => {
            if (id !== null && isSameEngine(event.payload, id) && isLinePayload(event.payload)) {
              handlers.onStderrLine(event.payload.line);
            }
          })
        );
        unlisteners.push(
          await bridge.listen(EVENTS.exit, (event) => {
            if (id !== null && isSameEngine(event.payload, id)) cleanup();
          })
        );
        id = await bridge.invoke("engine_spawn", { path });
      } catch (error) {
        handlers.onError(error instanceof Error ? error : new Error(String(error)));
        cleanup();
        return;
      }
      for (const command of pending.splice(0)) void writeNow(command);
      if (killed) {
        void bridge.invoke("engine_kill", { id }).catch(() => {
        }).then(() => cleanup());
      }
    })();
    return {
      path,
      write(command) {
        if (id === null) {
          pending.push(command);
          return;
        }
        void writeNow(command);
      },
      kill() {
        killed = true;
        if (id === null) return;
        void bridge.invoke("engine_kill", { id }).catch(() => {
        }).then(() => cleanup());
      },
      waitForExit() {
        return ready.then(() => exited);
      }
    };
  }

  // src/shared/orientation.ts
  var BOARD_FILES = "abcdefgh";
  function normalizePlayerColor(value) {
    return value === "b" ? "b" : "w";
  }
  function squareFromViewIndex(index, playerColor2) {
    var _a;
    const safe = Number.isFinite(index) ? Math.max(0, Math.min(63, Math.floor(index))) : 0;
    const row = Math.floor(safe / 8);
    const column = safe % 8;
    const rank2 = playerColor2 === "w" ? 8 - row : row + 1;
    const file2 = (_a = BOARD_FILES[playerColor2 === "w" ? column : 7 - column]) != null ? _a : "a";
    return "".concat(file2).concat(rank2);
  }
  function orderedSquares(playerColor2) {
    return Array.from(
      { length: 64 },
      (_2, index) => squareFromViewIndex(index, playerColor2)
    );
  }
  function squareCenter(square, playerColor2) {
    var _a, _b;
    const file2 = BOARD_FILES.indexOf((_a = square[0]) != null ? _a : "a");
    const rank2 = Number((_b = square[1]) != null ? _b : "1");
    const column = playerColor2 === "w" ? file2 : 7 - file2;
    const row = playerColor2 === "w" ? 8 - rank2 : rank2 - 1;
    return { x: column * 100 + 50, y: row * 100 + 50 };
  }
  function coordinateFor(square, playerColor2) {
    var _a;
    const file2 = (_a = square[0]) != null ? _a : "";
    const rank2 = Number(square[1]);
    return {
      file: rank2 === (playerColor2 === "w" ? 1 : 8) ? file2 : null,
      rank: file2 === (playerColor2 === "w" ? "a" : "h") ? String(rank2) : null
    };
  }
  function boardOrientationFromRecord(record2) {
    if (record2.boardOrientation === "w" || record2.boardOrientation === "b") {
      return record2.boardOrientation;
    }
    return record2.playerColor === "b" ? "b" : "w";
  }

  // src/client/tauriApi.ts
  function json(body, status = 200) {
    return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
  }
  function errorText(error) {
    return error instanceof Error ? error.message : String(error);
  }
  async function bodyOf(request) {
    try {
      const body = await request.json();
      if (body && typeof body === "object" && !Array.isArray(body)) return body;
    } catch (e2) {
    }
    throw new PgnValidationError("\u062F\u0631\u062E\u0648\u0627\u0633\u062A \u0627\u0631\u0633\u0627\u0644\u0634\u062F\u0647 \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A.");
  }
  function savedInput(body) {
    const game2 = parsePgn(body.pgn);
    const payload = payloadFromGame(game2, {
      white: body.white,
      black: body.black,
      result: validateResult(body.result),
      event: body.event,
      site: body.site,
      date: body.date
    }, true);
    const moves = Array.isArray(body.moves) ? body.moves : payload.moves;
    if (!sameMoves(moves, payload.moves)) throw new PgnValidationError("\u062D\u0631\u06A9\u0627\u062A \u0627\u0631\u0633\u0627\u0644\u0634\u062F\u0647 \u0628\u0627 PGN \u0645\u0637\u0627\u0628\u0642\u062A \u0646\u062F\u0627\u0631\u0646\u062F.");
    const clock2 = normalizeSavedClock(body.clock);
    const result = {
      white: payload.white,
      black: payload.black,
      result: payload.result,
      fen: payload.fen,
      startFen: payload.startFen,
      moves: payload.moves,
      pgn: payload.pgn,
      headers: payload.headers,
      playerColor: normalizePlayerColor(body.playerColor),
      ...body.boardOrientation === "w" || body.boardOrientation === "b" ? { boardOrientation: body.boardOrientation } : {},
      ...clock2 ? { clock: clock2 } : {}
    };
    const name = normalizeGameName(body.name);
    if (name) result.name = name;
    if (body.playMode === "pvp" || body.playMode === "ai") result.playMode = body.playMode;
    if (body.playHumanColor === "w" || body.playHumanColor === "b") result.playHumanColor = body.playHumanColor;
    if (isPlayLevel(body.playPlayerLevel)) result.playPlayerLevel = body.playPlayerLevel;
    if (isPlayLevel(body.playOpponentLevel)) result.playOpponentLevel = body.playOpponentLevel;
    return result;
  }
  function createTauriApiClient(bridge) {
    let enginePath = null;
    let wakeSentinel = null;
    const ready = bridge.invoke("engine_location").then((path) => {
      enginePath = path;
    }).catch(() => {
      enginePath = null;
    });
    const games = new TauriGameStore(bridge);
    const analysisStore = new TauriAnalysisStore(bridge);
    const analysis2 = new AnalysisService((path) => new UciEngine(path, (p2, handlers) => createTauriEngineTransport(p2, handlers, bridge)), () => enginePath ? { path: enginePath, source: "android-bundle" } : null);
    const gameAnalysis = new GameAnalysisService(analysis2, analysisStore);
    gameAnalysis.setGameVerifier(async (id, signature) => {
      var _a;
      return ((_a = await games.get(id)) == null ? void 0 : _a.signature) === signature;
    });
    const play = new PlayService(analysis2);
    return {
      async request(path, init = {}) {
        var _a, _b;
        await ready;
        const request = new Request(new URL(path, "http://app.local"), init);
        const url = new URL(request.url);
        const method = request.method.toUpperCase();
        const route = url.pathname;
        try {
          if (route === "/api/status" && method === "GET") return json(await analysis2.status());
          if (route === "/api/wake-lock/status" && method === "GET") {
            const available = "wakeLock" in navigator;
            return json({ ok: true, wakeLock: { available, held: Boolean(wakeSentinel && !wakeSentinel.released), detail: available ? "\u0642\u0641\u0644 \u0628\u06CC\u062F\u0627\u0631\u06CC Android \u0622\u0645\u0627\u062F\u0647 \u0627\u0633\u062A." : "\u0627\u06CC\u0646 \u062F\u0633\u062A\u06AF\u0627\u0647 \u0642\u0641\u0644 \u0628\u06CC\u062F\u0627\u0631\u06CC \u0635\u0641\u062D\u0647 \u0631\u0627 \u067E\u0634\u062A\u06CC\u0628\u0627\u0646\u06CC \u0646\u0645\u06CC\u200C\u06A9\u0646\u062F." } });
          }
          if (route === "/api/wake-lock/acquire" && method === "POST") {
            const manager = navigator.wakeLock;
            if (!manager) return json({ ok: true, wakeLock: { available: false, held: false, detail: "\u0642\u0641\u0644 \u0628\u06CC\u062F\u0627\u0631\u06CC \u062F\u0631 \u062F\u0633\u062A\u0631\u0633 \u0646\u06CC\u0633\u062A\u061B \u062A\u062D\u0644\u06CC\u0644 \u0627\u062F\u0627\u0645\u0647 \u062F\u0627\u0631\u062F." } });
            try {
              wakeSentinel = await manager.request("screen");
              (_a = wakeSentinel.addEventListener) == null ? void 0 : _a.call(wakeSentinel, "release", () => {
                wakeSentinel = null;
              });
              return json({ ok: true, wakeLock: { available: true, held: true, detail: "\u0642\u0641\u0644 \u0628\u06CC\u062F\u0627\u0631\u06CC Android \u0641\u0639\u0627\u0644 \u0627\u0633\u062A." } });
            } catch (error) {
              return json({ ok: true, wakeLock: { available: true, held: false, detail: "\u0642\u0641\u0644 \u0628\u06CC\u062F\u0627\u0631\u06CC \u0641\u0639\u0627\u0644 \u0646\u0634\u062F: ".concat(errorText(error)) } });
            }
          }
          if (route === "/api/wake-lock/release" && method === "POST") {
            if (wakeSentinel && !wakeSentinel.released) await wakeSentinel.release();
            wakeSentinel = null;
            return json({ ok: true, wakeLock: { available: "wakeLock" in navigator, held: false, detail: "\u0642\u0641\u0644 \u0628\u06CC\u062F\u0627\u0631\u06CC \u0622\u0632\u0627\u062F \u0634\u062F." } });
          }
          if (route === "/api/analyze" && method === "POST") {
            const b2 = await bodyOf(request);
            return json(await analysis2.analyze({ positionCommand: typeof b2.positionCommand === "string" ? b2.positionCommand : void 0, fen: typeof b2.fen === "string" ? b2.fen : void 0, moves: Array.isArray(b2.moves) ? b2.moves : void 0, movetime: b2.movetime }));
          }
          if (route === "/api/stop" && method === "POST") {
            await analysis2.stop();
            return json({ ok: true, stopped: true });
          }
          if (route === "/api/game-analysis/settings" && method === "GET") return json({ ok: true, settings: settingsForMode(url.searchParams.get("mode")), engineVersion: await analysis2.engineVersion() });
          if (route === "/api/game-analysis/status" && method === "GET") return json({ ok: true, progress: gameAnalysis.status() });
          if (route === "/api/game-analysis/start" && method === "POST") {
            const b2 = await bodyOf(request);
            const id = typeof b2.gameId === "string" ? b2.gameId : null;
            const record2 = id ? await games.get(id) : null;
            if (id && !record2) return json({ ok: false, error: "\u0628\u0627\u0632\u06CC \u06CC\u0627\u0641\u062A \u0646\u0634\u062F." }, 404);
            const pgn2 = (_b = record2 == null ? void 0 : record2.pgn) != null ? _b : b2.pgn;
            if (typeof pgn2 !== "string") throw new PgnValidationError("PGN \u0627\u0631\u0633\u0627\u0644\u0634\u062F\u0647 \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A.");
            const started = await gameAnalysis.start({ pgn: pgn2, gameId: id, gameSignature: record2 == null ? void 0 : record2.signature, mode: b2.mode });
            return json(started.ok ? { ok: true, ...started } : started, started.ok ? 200 : 400);
          }
          if (route === "/api/game-analysis/stop" && method === "POST") return json({ ok: true, stopped: await gameAnalysis.stop() });
          if (route === "/api/game-analysis/result" && method === "GET") {
            const id = url.searchParams.get("gameId");
            if (!id) return json({ ok: true, result: gameAnalysis.status().result });
            const record2 = await games.get(id);
            if (!record2) return json({ ok: false, error: "\u0628\u0627\u0632\u06CC \u06CC\u0627\u0641\u062A \u0646\u0634\u062F." }, 404);
            const requestedMode = url.searchParams.get("mode");
            return json({ ok: true, result: await gameAnalysis.loadForGame(id, record2.signature, requestedMode ? settingsForMode(requestedMode) : void 0), cached: true });
          }
          if (route === "/api/games" && method === "GET") return json({ ok: true, games: await games.list() });
          if (route === "/api/games" && method === "POST") {
            const input = savedInput(await bodyOf(request));
            if (!input.name) input.name = defaultGameName((/* @__PURE__ */ new Date()).toISOString());
            const saved = await games.save(input);
            if (!saved.ok) return json({ ok: false, error: "\u0627\u06CC\u0646 \u0628\u0627\u0632\u06CC \u0642\u0628\u0644\u0627\u064B \u0630\u062E\u06CC\u0631\u0647 \u0634\u062F\u0647 \u0627\u0633\u062A.", existingId: saved.existingId }, 409);
            return json({ ok: true, game: saved.game }, 201);
          }
          if (route === "/api/pgn/import" && method === "POST") {
            const b2 = await bodyOf(request);
            return json({ ok: true, payload: payloadFromPgn(b2.pgn) });
          }
          const match = route.match(/^\/api\/games\/([^/]+)(?:\/(pgn|analysis))?$/);
          if (match) {
            const id = decodeURIComponent(match[1]);
            const suffix = match[2];
            const game2 = await games.get(id);
            if (method === "GET" && suffix === "pgn") {
              if (!game2) return json({ ok: false, error: "\u0628\u0627\u0632\u06CC \u06CC\u0627\u0641\u062A \u0646\u0634\u062F." }, 404);
              return new Response(game2.pgn, { headers: { "Content-Type": "application/x-chess-pgn; charset=utf-8", "Content-Disposition": 'attachment; filename="game-'.concat(id.slice(0, 8), '.pgn"') } });
            }
            if (method === "GET" && suffix === "analysis") {
              if (!game2) return json({ ok: false, error: "\u0628\u0627\u0632\u06CC \u06CC\u0627\u0641\u062A \u0646\u0634\u062F." }, 404);
              const stored = await analysisStore.get(id);
              if (!stored) return json({ ok: false, error: "\u062A\u062D\u0644\u06CC\u0644 \u0630\u062E\u06CC\u0631\u0647\u0634\u062F\u0647 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F." }, 404);
              const requestedMode = url.searchParams.get("mode");
              const settings = requestedMode ? settingsForMode(requestedMode) : stored.settings;
              const mismatch = analysisMismatchReason(stored, game2.signature, settings, await analysis2.engineVersion());
              if (mismatch) return json({ ok: false, code: "analysis_mismatch", reason: mismatch, error: new AnalysisMismatchError(mismatch).message }, 409);
              return json({ ok: true, result: stored, cached: true });
            }
            if (method === "GET") return game2 ? json({ ok: true, game: game2 }) : json({ ok: false, error: "\u0628\u0627\u0632\u06CC \u06CC\u0627\u0641\u062A \u0646\u0634\u062F." }, 404);
            if (method === "PATCH") {
              const b2 = await bodyOf(request);
              const renamed = await games.rename(id, b2.name, { expectedUpdatedAt: typeof b2.expectedUpdatedAt === "string" ? b2.expectedUpdatedAt : void 0 });
              if (!renamed.ok) return json({ ok: false, code: renamed.reason === "conflict" ? "game_conflict" : void 0, error: renamed.reason === "invalid-name" ? "\u0646\u0627\u0645 \u0628\u0627\u0632\u06CC \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A." : "\u0628\u0627\u0632\u06CC \u06CC\u0627\u0641\u062A \u0646\u0634\u062F." }, renamed.reason === "conflict" ? 409 : renamed.reason === "invalid-name" ? 400 : 404);
              return json({ ok: true, game: renamed.game, unchanged: renamed.unchanged });
            }
            if (method === "PUT") {
              const b2 = await bodyOf(request);
              const updated = await games.update(id, savedInput(b2), { expectedUpdatedAt: typeof b2.expectedUpdatedAt === "string" ? b2.expectedUpdatedAt : void 0 });
              if (!updated.ok) return json({ ok: false, code: updated.reason === "conflict" ? "game_conflict" : void 0, error: "\u0628\u0627\u0632\u06CC \u06CC\u0627\u0641\u062A \u0646\u0634\u062F." }, updated.reason === "conflict" ? 409 : 404);
              return json({ ok: true, game: updated.game, unchanged: updated.unchanged });
            }
            if (method === "DELETE") {
              await gameAnalysis.clear(id);
              const deleted = await games.delete(id);
              await analysisStore.delete(id);
              return deleted ? json({ ok: true, deleted: true }) : json({ ok: false, error: "\u0628\u0627\u0632\u06CC \u06CC\u0627\u0641\u062A \u0646\u0634\u062F." }, 404);
            }
            return json({ ok: false, error: "\u0631\u0648\u0634 \u062F\u0631\u062E\u0648\u0627\u0633\u062A \u0645\u062C\u0627\u0632 \u0646\u06CC\u0633\u062A." }, 405);
          }
          if (route === "/api/play/start" && method === "POST") {
            const b2 = await bodyOf(request);
            if (!isPlayLevel(b2.level)) return json({ ok: false, error: "\u0633\u0637\u062D \u0642\u062F\u0631\u062A \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A." }, 400);
            await analysis2.stop();
            const started = await play.start({ fen: typeof b2.fen === "string" ? b2.fen : "", moves: Array.isArray(b2.moves) ? b2.moves : [], level: b2.level });
            return json(started.ok ? { ok: true, ...started } : started, started.ok ? 200 : 400);
          }
          if (route === "/api/play/status" && method === "GET") return json({ ok: true, progress: play.getStatus() });
          if (route === "/api/play/stop" && method === "POST") return json({ ok: true, stopped: await play.stop() });
          if (route === "/api/play/exit" && method === "POST") {
            await play.close();
            return json({ ok: true, closed: true });
          }
          return json({ ok: false, error: "Unknown API endpoint" }, 404);
        } catch (error) {
          const status = error instanceof AnalysisMismatchError ? 409 : error instanceof PgnValidationError ? 400 : 503;
          return json({ ok: false, error: errorText(error), ...error instanceof AnalysisMismatchError ? { code: "analysis_mismatch", reason: error.reason } : {} }, status);
        }
      }
    };
  }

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
    return id ? { method: "PUT", url: "/api/games/".concat(encodeURIComponent(id)) } : { method: "POST", url: "/api/games" };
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

  // src/shared/focusColor.ts
  var MISTAKE_QUALITIES = /* @__PURE__ */ new Set([
    "inaccuracy",
    "mistake",
    "blunder",
    "missed-win"
  ]);
  function toFocusWhite(score, sideToMove2) {
    return toWhiteScore(score, sideToMove2);
  }
  function focusValue(score, sideToMove2, targetColor2) {
    return playerValue(toFocusWhite(score, sideToMove2), targetColor2);
  }
  function focusScoreText(score, sideToMove2, targetColor2) {
    const value = focusValue(score, sideToMove2, targetColor2);
    if (score.kind === "mate") {
      const plies = Math.max(1, Math.abs(score.value));
      return value > 0 ? "\u0645\u0627\u062A \u062F\u0631 ".concat(plies, " \u067E\u0644\u0627\u06CC \u2014 \u0628\u0647 \u0646\u0641\u0639 \u0647\u062F\u0641") : "\u0645\u0627\u062A \u062F\u0631 ".concat(plies, " \u067E\u0644\u0627\u06CC \u2014 \u0639\u0644\u06CC\u0647 \u0647\u062F\u0641");
    }
    return "".concat(value > 0 ? "+" : "").concat((value / 100).toFixed(2));
  }
  function focusVerdict(score, sideToMove2, targetColor2) {
    if (score.kind === "mate") {
      return focusValue(score, sideToMove2, targetColor2) > 0 ? "mate-for" : "mate-against";
    }
    const value = focusValue(score, sideToMove2, targetColor2);
    const { winCp, noWinCp } = CLASSIFICATION_CONFIG;
    if (value >= winCp) return "winning";
    if (value >= noWinCp) return "advantage";
    if (value <= -winCp) return "lost";
    if (value <= -noWinCp) return "hard";
    return "balanced";
  }
  function focusAdvice(verdict) {
    switch (verdict) {
      case "winning":
        return "\u0645\u0633\u06CC\u0631 \u0628\u0631\u0646\u062F\u0647 \u0637\u0628\u0642 \u0627\u0631\u0632\u06CC\u0627\u0628\u06CC Stockfish";
      case "advantage":
        return "\u0628\u0631\u062A\u0631\u06CC \u0646\u0633\u0628\u06CC\u061B \u0628\u0647\u062A\u0631\u06CC\u0646 \u0627\u062F\u0627\u0645\u0647\u0654 \u0645\u0648\u062C\u0648\u062F";
      case "balanced":
        return "\u0645\u0648\u0642\u0639\u06CC\u062A \u0645\u0633\u0627\u0648\u06CC\u061B \u062D\u0641\u0638 \u062A\u0639\u0627\u062F\u0644 \u0648 \u062A\u0644\u0627\u0634 \u0628\u0631\u0627\u06CC \u0641\u0631\u0635\u062A";
      case "hard":
        return "\u0645\u0648\u0642\u0639\u06CC\u062A \u062F\u0634\u0648\u0627\u0631\u061B \u0628\u0647\u062A\u0631\u06CC\u0646 \u062A\u0644\u0627\u0634 \u0628\u0631\u0627\u06CC \u0628\u0627\u0632\u06AF\u0634\u062A";
      case "lost":
        return "\u0628\u0627 \u0628\u0627\u0632\u06CC \u0628\u0647\u06CC\u0646\u0647\u0654 \u0645\u0648\u062A\u0648\u0631\u060C \u067E\u06CC\u0631\u0648\u0632\u06CC \u06CC\u0627\u0641\u062A \u0646\u0634\u062F";
      case "mate-for":
        return "\u0645\u0627\u062A \u0628\u0647 \u0646\u0641\u0639 \u0631\u0646\u06AF \u0647\u062F\u0641";
      case "mate-against":
        return "\u062E\u0637\u0631 \u0645\u0627\u062A\u061B \u0628\u0647\u062A\u0631\u06CC\u0646 \u062F\u0641\u0627\u0639 \u0644\u0627\u0632\u0645 \u0627\u0633\u062A";
    }
  }
  function isTargetMistake(move, targetColor2) {
    return move.color === targetColor2 && MISTAKE_QUALITIES.has(move.quality);
  }

  // node_modules/preact/dist/preact.module.js
  var n;
  var l;
  var u;
  var t;
  var i;
  var r;
  var o;
  var e;
  var f;
  var c;
  var a;
  var s;
  var h;
  var p;
  var v;
  var y;
  var d = {};
  var w = [];
  var _ = /acit|ex(?:s|g|n|p|$)|rph|grid|ows|mnc|ntw|ine[ch]|zoo|^ord|itera/i;
  var g = Array.isArray;
  function m(n2, l2) {
    for (var u3 in l2) n2[u3] = l2[u3];
    return n2;
  }
  function b(n2) {
    n2 && n2.parentNode && n2.parentNode.removeChild(n2);
  }
  function k(l2, u3, t2) {
    var i2, r2, o2, e2 = {};
    for (o2 in u3) "key" == o2 ? i2 = u3[o2] : "ref" == o2 ? r2 = u3[o2] : e2[o2] = u3[o2];
    if (arguments.length > 2 && (e2.children = arguments.length > 3 ? n.call(arguments, 2) : t2), "function" == typeof l2 && null != l2.defaultProps) for (o2 in l2.defaultProps) void 0 === e2[o2] && (e2[o2] = l2.defaultProps[o2]);
    return x(l2, e2, i2, r2, null);
  }
  function x(n2, t2, i2, r2, o2) {
    var e2 = { type: n2, props: t2, key: i2, ref: r2, __k: null, __: null, __b: 0, __e: null, __c: null, constructor: void 0, __v: null == o2 ? ++u : o2, __i: -1, __u: 0 };
    return null == o2 && null != l.vnode && l.vnode(e2), e2;
  }
  function S(n2) {
    return n2.children;
  }
  function C(n2, l2) {
    this.props = n2, this.context = l2;
  }
  function $(n2, l2) {
    if (null == l2) return n2.__ ? $(n2.__, n2.__i + 1) : null;
    for (var u3; l2 < n2.__k.length; l2++) if (null != (u3 = n2.__k[l2]) && null != u3.__e) return u3.__e;
    return "function" == typeof n2.type ? $(n2) : null;
  }
  function I(n2) {
    if (n2.__P && n2.__d) {
      var u3 = n2.__v, t2 = u3.__e, i2 = [], r2 = [], o2 = m({}, u3);
      o2.__v = u3.__v + 1, l.vnode && l.vnode(o2), q(n2.__P, o2, u3, n2.__n, n2.__P.namespaceURI, 32 & u3.__u ? [t2] : null, i2, null == t2 ? $(u3) : t2, !!(32 & u3.__u), r2), o2.__v = u3.__v, o2.__.__k[o2.__i] = o2, D(i2, o2, r2), u3.__e = u3.__ = null, o2.__e != t2 && P(o2);
    }
  }
  function P(n2) {
    if (null != (n2 = n2.__) && null != n2.__c) return n2.__e = n2.__c.base = null, n2.__k.some(function(l2) {
      if (null != l2 && null != l2.__e) return n2.__e = n2.__c.base = l2.__e;
    }), P(n2);
  }
  function A(n2) {
    (!n2.__d && (n2.__d = true) && i.push(n2) && !H.__r++ || r != l.debounceRendering) && ((r = l.debounceRendering) || o)(H);
  }
  function H() {
    try {
      for (var n2, l2 = 1; i.length; ) i.length > l2 && i.sort(e), n2 = i.shift(), l2 = i.length, I(n2);
    } finally {
      i.length = H.__r = 0;
    }
  }
  function L(n2, l2, u3, t2, i2, r2, o2, e2, f3, c2, a2) {
    var s2, h2, p2, v2, y2, _2, g2 = t2 && t2.__k || w, m2 = l2.length;
    for (f3 = T(u3, l2, g2, f3, m2), s2 = 0; s2 < m2; s2++) null != (p2 = u3.__k[s2]) && (h2 = -1 != p2.__i && g2[p2.__i] || d, p2.__i = s2, _2 = q(n2, p2, h2, i2, r2, o2, e2, f3, c2, a2), v2 = p2.__e, p2.ref && h2.ref != p2.ref && (h2.ref && J(h2.ref, null, p2), a2.push(p2.ref, p2.__c || v2, p2)), null == y2 && null != v2 && (y2 = v2), 4 & p2.__u ? (f3 = j(p2, f3, n2), h2.__e && (h2.__e = null)) : "function" == typeof p2.type && void 0 !== _2 ? f3 = _2 : v2 && (f3 = v2.nextSibling), p2.__u &= -7);
    return u3.__e = y2, f3;
  }
  function T(n2, l2, u3, t2, i2) {
    var r2, o2, e2, f3, c2, a2 = u3.length, s2 = a2, h2 = 0;
    for (n2.__k = new Array(i2), r2 = 0; r2 < i2; r2++) null != (o2 = l2[r2]) && "boolean" != typeof o2 && "function" != typeof o2 ? ("string" == typeof o2 || "number" == typeof o2 || "bigint" == typeof o2 || o2.constructor == String ? o2 = n2.__k[r2] = x(null, o2, null, null, null) : g(o2) ? o2 = n2.__k[r2] = x(S, { children: o2 }, null, null, null) : void 0 === o2.constructor && o2.__b > 0 ? o2 = n2.__k[r2] = x(o2.type, o2.props, o2.key, o2.ref ? o2.ref : null, o2.__v) : n2.__k[r2] = o2, f3 = r2 + h2, o2.__ = n2, o2.__b = n2.__b + 1, e2 = null, -1 != (c2 = o2.__i = O(o2, u3, f3, s2)) && (s2--, (e2 = u3[c2]) && (e2.__u |= 2)), null == e2 || null == e2.__v ? (-1 == c2 && (i2 > a2 ? h2-- : i2 < a2 && h2++), "function" != typeof o2.type && (o2.__u |= 4)) : c2 != f3 && (c2 == f3 - 1 ? h2-- : c2 == f3 + 1 ? h2++ : (c2 > f3 ? h2-- : h2++, o2.__u |= 4))) : n2.__k[r2] = null;
    if (s2) for (r2 = 0; r2 < a2; r2++) null != (e2 = u3[r2]) && 0 == (2 & e2.__u) && (e2.__e == t2 && (t2 = $(e2)), K(e2, e2));
    return t2;
  }
  function j(n2, l2, u3) {
    var t2, i2;
    if ("function" == typeof n2.type) {
      for (t2 = n2.__k, i2 = 0; t2 && i2 < t2.length; i2++) t2[i2] && (t2[i2].__ = n2, l2 = j(t2[i2], l2, u3));
      return l2;
    }
    n2.__e != l2 && (l2 && n2.type && !l2.parentNode && (l2 = $(n2)), l2 = u3.insertBefore(n2.__e, l2 || null));
    do {
      l2 = l2 && l2.nextSibling;
    } while (null != l2 && 8 == l2.nodeType);
    return l2;
  }
  function O(n2, l2, u3, t2) {
    var i2, r2, o2, e2 = n2.key, f3 = n2.type, c2 = l2[u3], a2 = null != c2 && 0 == (2 & c2.__u);
    if (null === c2 && null == e2 || a2 && e2 == c2.key && f3 == c2.type) return u3;
    if (t2 > (a2 ? 1 : 0)) {
      for (i2 = u3 - 1, r2 = u3 + 1; i2 >= 0 || r2 < l2.length; ) if (null != (c2 = l2[o2 = i2 >= 0 ? i2-- : r2++]) && 0 == (2 & c2.__u) && e2 == c2.key && f3 == c2.type) return o2;
    }
    return -1;
  }
  function z(n2, l2, u3) {
    "-" == l2[0] ? n2.setProperty(l2, null == u3 ? "" : u3) : n2[l2] = null == u3 ? "" : "number" != typeof u3 || _.test(l2) ? u3 : u3 + "px";
  }
  function N(n2, l2, u3, t2, i2) {
    var r2, o2;
    n: if ("style" == l2) if ("string" == typeof u3) n2.style.cssText = u3;
    else {
      if ("string" == typeof t2 && (n2.style.cssText = t2 = ""), t2) for (l2 in t2) u3 && l2 in u3 || z(n2.style, l2, "");
      if (u3) for (l2 in u3) t2 && u3[l2] == t2[l2] || z(n2.style, l2, u3[l2]);
    }
    else if ("o" == l2[0] && "n" == l2[1]) r2 = l2 != (l2 = l2.replace(s, "$1")), o2 = l2.toLowerCase(), l2 = o2 in n2 || "onFocusOut" == l2 || "onFocusIn" == l2 ? o2.slice(2) : l2.slice(2), n2.l || (n2.l = {}), n2.l[l2 + r2] = u3, u3 ? t2 ? u3[a] = t2[a] : (u3[a] = h, n2.addEventListener(l2, r2 ? v : p, r2)) : n2.removeEventListener(l2, r2 ? v : p, r2);
    else {
      if ("http://www.w3.org/2000/svg" == i2) l2 = l2.replace(/xlink(H|:h)/, "h").replace(/sName$/, "s");
      else if ("width" != l2 && "height" != l2 && "href" != l2 && "list" != l2 && "form" != l2 && "tabIndex" != l2 && "download" != l2 && "rowSpan" != l2 && "colSpan" != l2 && "role" != l2 && "popover" != l2 && l2 in n2) try {
        n2[l2] = null == u3 ? "" : u3;
        break n;
      } catch (n3) {
      }
      "function" == typeof u3 || (null == u3 || false === u3 && "-" != l2[4] ? n2.removeAttribute(l2) : n2.setAttribute(l2, "popover" == l2 && 1 == u3 ? "" : u3));
    }
  }
  function V(n2) {
    return function(u3) {
      if (this.l) {
        var t2 = this.l[u3.type + n2];
        if (null == u3[c]) u3[c] = h++;
        else if (u3[c] < t2[a]) return;
        return t2(l.event ? l.event(u3) : u3);
      }
    };
  }
  function q(n2, u3, t2, i2, r2, o2, e2, f3, c2, a2) {
    var s2, h2, p2, v2, y2, d2, _2, k2, x2, M, I2, P2, A2, H2, T3, j2, F = u3.type;
    if (void 0 !== u3.constructor) return null;
    128 & t2.__u && (c2 = !!(32 & t2.__u), o2 = [f3 = u3.__e = t2.__e]), (s2 = l.__b) && s2(u3);
    n: if ("function" == typeof F) {
      h2 = e2.length;
      try {
        if (x2 = u3.props, M = F.prototype && F.prototype.render, I2 = (s2 = F.contextType) && i2[s2.__c], P2 = s2 ? I2 ? I2.props.value : s2.__ : i2, t2.__c ? k2 = (p2 = u3.__c = t2.__c).__ = p2.__E : (M ? u3.__c = p2 = new F(x2, P2) : (u3.__c = p2 = new C(x2, P2), p2.constructor = F, p2.render = Q), I2 && I2.sub(p2), p2.state || (p2.state = {}), p2.__n = i2, v2 = p2.__d = true, p2.__h = [], p2._sb = []), M && null == p2.__s && (p2.__s = p2.state), M && null != F.getDerivedStateFromProps && (p2.__s == p2.state && (p2.__s = m({}, p2.__s)), m(p2.__s, F.getDerivedStateFromProps(x2, p2.__s))), y2 = p2.props, d2 = p2.state, p2.__v = u3, v2) M && null == F.getDerivedStateFromProps && null != p2.componentWillMount && p2.componentWillMount(), M && null != p2.componentDidMount && p2.__h.push(p2.componentDidMount);
        else {
          if (M && null == F.getDerivedStateFromProps && x2 !== y2 && null != p2.componentWillReceiveProps && p2.componentWillReceiveProps(x2, P2), u3.__v == t2.__v || !p2.__e && null != p2.shouldComponentUpdate && false === p2.shouldComponentUpdate(x2, p2.__s, P2)) {
            u3.__v != t2.__v && (p2.props = x2, p2.state = p2.__s, p2.__d = false), u3.__e = t2.__e, u3.__k = t2.__k, u3.__k.some(function(n3) {
              n3 && (n3.__ = u3);
            }), w.push.apply(p2.__h, p2._sb), p2._sb = [], p2.__h.length && e2.push(p2), f3 = $(t2);
            break n;
          }
          null != p2.componentWillUpdate && p2.componentWillUpdate(x2, p2.__s, P2), M && null != p2.componentDidUpdate && p2.__h.push(function() {
            p2.componentDidUpdate(y2, d2, _2);
          });
        }
        if (p2.context = P2, p2.props = x2, p2.__P = n2, p2.__e = false, A2 = l.__r, H2 = 0, M) p2.state = p2.__s, p2.__d = false, A2 && A2(u3), s2 = p2.render(p2.props, p2.state, p2.context), w.push.apply(p2.__h, p2._sb), p2._sb = [];
        else do {
          p2.__d = false, A2 && A2(u3), s2 = p2.render(p2.props, p2.state, p2.context), p2.state = p2.__s;
        } while (p2.__d && ++H2 < 25);
        p2.state = p2.__s, null != p2.getChildContext && (i2 = m(m({}, i2), p2.getChildContext())), M && !v2 && null != p2.getSnapshotBeforeUpdate && (_2 = p2.getSnapshotBeforeUpdate(y2, d2)), T3 = null != s2 && s2.type === S && null == s2.key ? E(s2.props.children) : s2, f3 = L(n2, g(T3) ? T3 : [T3], u3, t2, i2, r2, o2, e2, f3, c2, a2), p2.base = u3.__e, u3.__u &= -161, p2.__h.length && e2.push(p2), k2 && (p2.__E = p2.__ = null);
      } catch (n3) {
        if (e2.length = h2, u3.__v = null, c2 || null != o2) {
          if (n3.then) {
            for (u3.__u |= c2 ? 160 : 128; f3 && 8 == f3.nodeType && f3.nextSibling; ) f3 = f3.nextSibling;
            null != o2 && (o2[o2.indexOf(f3)] = null), u3.__e = f3;
          } else if (null != o2) for (j2 = o2.length; j2--; ) b(o2[j2]);
        } else u3.__e = t2.__e;
        null == u3.__k && (u3.__k = t2.__k || []), n3.then || B(u3), l.__e(n3, u3, t2);
      }
    } else null == o2 && u3.__v == t2.__v ? (u3.__k = t2.__k, u3.__e = t2.__e) : f3 = u3.__e = G(t2.__e, u3, t2, i2, r2, o2, e2, c2, a2);
    return (s2 = l.diffed) && s2(u3), 128 & u3.__u ? void 0 : f3;
  }
  function B(n2) {
    n2 && (n2.__c && (n2.__c.__e = true), n2.__k && n2.__k.some(B));
  }
  function D(n2, u3, t2) {
    for (var i2 = 0; i2 < t2.length; i2++) J(t2[i2], t2[++i2], t2[++i2]);
    l.__c && l.__c(u3, n2), n2.some(function(u4) {
      try {
        n2 = u4.__h, u4.__h = [], n2.some(function(n3) {
          n3.call(u4);
        });
      } catch (n3) {
        l.__e(n3, u4.__v);
      }
    });
  }
  function E(n2) {
    return "object" != typeof n2 || null == n2 || n2.__b > 0 ? n2 : g(n2) ? n2.map(E) : void 0 !== n2.constructor ? null : m({}, n2);
  }
  function G(u3, t2, i2, r2, o2, e2, f3, c2, a2) {
    var s2, h2, p2, v2, y2, w2, _2, m2 = i2.props || d, k2 = t2.props, x2 = t2.type;
    if ("svg" == x2 ? o2 = "http://www.w3.org/2000/svg" : "math" == x2 ? o2 = "http://www.w3.org/1998/Math/MathML" : o2 || (o2 = "http://www.w3.org/1999/xhtml"), null != e2) {
      for (s2 = 0; s2 < e2.length; s2++) if ((y2 = e2[s2]) && "setAttribute" in y2 == !!x2 && (x2 ? y2.localName == x2 : 3 == y2.nodeType)) {
        u3 = y2, e2[s2] = null;
        break;
      }
    }
    if (null == u3) {
      if (null == x2) return document.createTextNode(k2);
      u3 = document.createElementNS(o2, x2, k2.is && k2), c2 && (l.__m && l.__m(t2, e2), c2 = false), e2 = null;
    }
    if (null == x2) m2 === k2 || c2 && u3.data == k2 || (u3.data = k2);
    else {
      if (e2 = "textarea" == x2 && null != k2.defaultValue ? null : e2 && n.call(u3.childNodes), !c2 && null != e2) for (m2 = {}, s2 = 0; s2 < u3.attributes.length; s2++) m2[(y2 = u3.attributes[s2]).name] = y2.value;
      for (s2 in m2) y2 = m2[s2], "dangerouslySetInnerHTML" == s2 ? p2 = y2 : "children" == s2 || s2 in k2 || "value" == s2 && "defaultValue" in k2 || "checked" == s2 && "defaultChecked" in k2 || N(u3, s2, null, y2, o2);
      for (s2 in k2) y2 = k2[s2], "children" == s2 ? v2 = y2 : "dangerouslySetInnerHTML" == s2 ? h2 = y2 : "value" == s2 ? w2 = y2 : "checked" == s2 ? _2 = y2 : c2 && "function" != typeof y2 || m2[s2] === y2 || N(u3, s2, y2, m2[s2], o2);
      if (h2) c2 || p2 && (h2.__html == p2.__html || h2.__html == u3.innerHTML) || (u3.innerHTML = h2.__html), t2.__k = [];
      else if (p2 && (u3.innerHTML = ""), L("template" == t2.type ? u3.content : u3, g(v2) ? v2 : [v2], t2, i2, r2, "foreignObject" == x2 ? "http://www.w3.org/1999/xhtml" : o2, e2, f3, e2 ? e2[0] : i2.__k && $(i2, 0), c2, a2), null != e2) for (s2 = e2.length; s2--; ) b(e2[s2]);
      c2 && "textarea" != x2 || (s2 = "value", "progress" == x2 && null == w2 ? u3.removeAttribute("value") : null != w2 && (w2 !== u3[s2] || "progress" == x2 && !w2 || "option" == x2 && w2 != m2[s2]) && N(u3, s2, w2, m2[s2], o2), s2 = "checked", null != _2 && _2 != u3[s2] && N(u3, s2, _2, m2[s2], o2));
    }
    return u3;
  }
  function J(n2, u3, t2) {
    try {
      if ("function" == typeof n2) {
        var i2 = "function" == typeof n2.__u;
        i2 && n2.__u(), i2 && null == u3 || (n2.__u = n2(u3));
      } else n2.current = u3;
    } catch (n3) {
      l.__e(n3, t2);
    }
  }
  function K(n2, u3, t2) {
    var i2, r2;
    if (l.unmount && l.unmount(n2), (i2 = n2.ref) && (i2.current && i2.current != n2.__e || J(i2, null, u3)), null != (i2 = n2.__c)) {
      if (i2.componentWillUnmount) try {
        i2.componentWillUnmount();
      } catch (n3) {
        l.__e(n3, u3);
      }
      i2.base = i2.__P = i2.__n = null;
    }
    if (i2 = n2.__k) for (r2 = 0; r2 < i2.length; r2++) i2[r2] && K(i2[r2], u3, t2 || "function" != typeof n2.type);
    t2 || b(n2.__e), n2.__c = n2.__ = n2.__e = void 0;
  }
  function Q(n2, l2, u3) {
    return this.constructor(n2, u3);
  }
  function R(u3, t2, i2) {
    var r2, o2, e2, f3;
    t2 == document && (t2 = document.documentElement), l.__ && l.__(u3, t2), o2 = (r2 = "function" == typeof i2) ? null : i2 && i2.__k || t2.__k, e2 = [], f3 = [], q(t2, u3 = (!r2 && i2 || t2).__k = k(S, null, [u3]), o2 || d, d, t2.namespaceURI, !r2 && i2 ? [i2] : o2 ? null : t2.firstChild ? n.call(t2.childNodes) : null, e2, !r2 && i2 ? i2 : o2 ? o2.__e : t2.firstChild, r2, f3), D(e2, u3, f3), u3.props.children = null;
  }
  n = w.slice, l = { __e: function(n2, l2, u3, t2) {
    for (var i2, r2, o2; l2 = l2.__; ) if ((i2 = l2.__c) && !i2.__) try {
      if ((r2 = i2.constructor) && null != r2.getDerivedStateFromError && (i2.setState(r2.getDerivedStateFromError(n2)), o2 = i2.__d), null != i2.componentDidCatch && (i2.componentDidCatch(n2, t2 || {}), o2 = i2.__d), o2) return i2.__E = i2;
    } catch (l3) {
      n2 = l3;
    }
    throw n2;
  } }, u = 0, t = function(n2) {
    return null != n2 && void 0 === n2.constructor;
  }, C.prototype.setState = function(n2, l2) {
    var u3;
    u3 = null != this.__s && this.__s != this.state ? this.__s : this.__s = m({}, this.state), "function" == typeof n2 && (n2 = n2(m({}, u3), this.props)), n2 && m(u3, n2), null != n2 && this.__v && (l2 && this._sb.push(l2), A(this));
  }, C.prototype.forceUpdate = function(n2) {
    this.__v && (this.__e = true, n2 && this.__h.push(n2), A(this));
  }, C.prototype.render = S, i = [], o = "function" == typeof Promise ? Promise.prototype.then.bind(Promise.resolve()) : setTimeout, e = function(n2, l2) {
    return n2.__v.__b - l2.__v.__b;
  }, H.__r = 0, f = Math.random().toString(8), c = "__d" + f, a = "__a" + f, s = /(PointerCapture)$|Capture$/i, h = 0, p = V(false), v = V(true), y = 0;

  // web/pieceLabels.ts
  var PIECE_LABELS = {
    wp: "\u0633\u0631\u0628\u0627\u0632 \u0633\u0641\u06CC\u062F",
    wn: "\u0627\u0633\u0628 \u0633\u0641\u06CC\u062F",
    wb: "\u0641\u06CC\u0644 \u0633\u0641\u06CC\u062F",
    wr: "\u0631\u062E \u0633\u0641\u06CC\u062F",
    wq: "\u0648\u0632\u06CC\u0631 \u0633\u0641\u06CC\u062F",
    wk: "\u0634\u0627\u0647 \u0633\u0641\u06CC\u062F",
    bp: "\u0633\u0631\u0628\u0627\u0632 \u0633\u06CC\u0627\u0647",
    bn: "\u0627\u0633\u0628 \u0633\u06CC\u0627\u0647",
    bb: "\u0641\u06CC\u0644 \u0633\u06CC\u0627\u0647",
    br: "\u0631\u062E \u0633\u06CC\u0627\u0647",
    bq: "\u0648\u0632\u06CC\u0631 \u0633\u06CC\u0627\u0647",
    bk: "\u0634\u0627\u0647 \u0633\u06CC\u0627\u0647"
  };

  // node_modules/preact/jsx-runtime/dist/jsxRuntime.module.js
  var f2 = 0;
  function u2(e2, t2, n2, o2, i2, u3) {
    t2 || (t2 = {});
    var a2, c2, p2 = t2;
    if ("ref" in p2) for (c2 in p2 = {}, t2) "ref" == c2 ? a2 = t2[c2] : p2[c2] = t2[c2];
    var l2 = { type: e2, props: p2, key: n2, ref: a2, __k: null, __: null, __b: 0, __e: null, __c: null, constructor: void 0, __v: --f2, __i: -1, __u: 0, __source: i2, __self: u3 };
    if ("function" == typeof e2 && (a2 = e2.defaultProps)) for (c2 in a2) void 0 === p2[c2] && (p2[c2] = a2[c2]);
    return l.vnode && l.vnode(l2), l2;
  }

  // web/components/Board.tsx
  function squareClasses(view) {
    const classes = ["square", view.light ? "light" : "dark"];
    if (view.grain) classes.push(view.grain);
    if (view.selected) classes.push("selected");
    if (view.target) classes.push("target");
    if (view.lastMove) classes.push("last-move");
    if (view.check) classes.push("check");
    return classes.join(" ");
  }
  function pieceAlt(piece) {
    var _a;
    return (_a = PIECE_LABELS["".concat(piece.color).concat(piece.type)]) != null ? _a : "\u0645\u0647\u0631\u0647";
  }
  function Board({ squares, pieceSrc: pieceSrc2, arrows }) {
    return /* @__PURE__ */ u2(S, { children: [
      squares.map((view) => /* @__PURE__ */ u2("div", { class: squareClasses(view), "data-square": view.square, children: [
        view.piece ? /* @__PURE__ */ u2(
          "img",
          {
            src: pieceSrc2(view.piece.color, view.piece.type),
            alt: pieceAlt(view.piece),
            draggable: false
          }
        ) : null,
        view.coordinates.file ? /* @__PURE__ */ u2("span", { class: "coord file", children: view.coordinates.file }) : null,
        view.coordinates.rank ? /* @__PURE__ */ u2("span", { class: "coord rank", children: view.coordinates.rank }) : null
      ] }, view.square)),
      arrows.length > 0 ? /* @__PURE__ */ u2("svg", { class: "arrows", viewBox: "0 0 800 800", "aria-hidden": "true", children: arrows.map((arrow) => /* @__PURE__ */ u2("g", { opacity: "0.82", children: [
        /* @__PURE__ */ u2(
          "path",
          {
            d: arrow.path,
            fill: "none",
            stroke: arrow.color,
            "stroke-width": "10",
            "stroke-linecap": "round",
            "stroke-linejoin": "round"
          }
        ),
        /* @__PURE__ */ u2("polygon", { points: arrow.head, fill: arrow.color })
      ] }, arrow.marker)) }) : null
    ] });
  }

  // web/components/EvalBar.tsx
  function EvalBar({ percent, label }) {
    return /* @__PURE__ */ u2(S, { children: [
      /* @__PURE__ */ u2("div", { class: "eval-bar", children: [
        /* @__PURE__ */ u2("div", { class: "eval-black" }),
        /* @__PURE__ */ u2("div", { id: "eval-white", class: "eval-white", style: { height: "".concat(percent, "%") } }),
        /* @__PURE__ */ u2("div", { class: "eval-mid" })
      ] }),
      /* @__PURE__ */ u2("span", { id: "eval-label", class: "eval-label", children: label })
    ] });
  }

  // web/i18n.ts
  var LANG_KEY = "chessai.lang";
  function isLang(value) {
    return value === "fa" || value === "en";
  }
  function storedLang() {
    try {
      const raw = localStorage.getItem(LANG_KEY);
      return isLang(raw) ? raw : "en";
    } catch (e2) {
      return "en";
    }
  }
  function persistLang(lang2) {
    try {
      localStorage.setItem(LANG_KEY, lang2);
    } catch (e2) {
    }
  }
  function T2(lang2, fa, en) {
    return lang2 === "fa" ? fa : en;
  }
  function sideName(lang2, side2) {
    return T2(lang2, side2 === "w" ? "\u0633\u0641\u06CC\u062F" : "\u0633\u06CC\u0627\u0647", side2 === "w" ? "White" : "Black");
  }
  var NORMALIZE = /[\u200c\u200e\u200f]/g;
  function normalize(value) {
    return value.replace(NORMALIZE, "").replace(/\s+/g, " ").trim();
  }
  var STATIC_EN = Object.fromEntries(
    Object.entries({
      "\u062A\u062D\u0644\u06CC\u0644\u06AF\u0631 \u0622\u0641\u0644\u0627\u06CC\u0646 \u0634\u0637\u0631\u0646\u062C \u2014 Stockfish 19": "Offline chess analyzer \u2014 Stockfish 19",
      "\u062A\u062D\u0644\u06CC\u0644 \u0622\u0641\u0644\u0627\u06CC\u0646 \u0634\u0637\u0631\u0646\u062C": "Offline chess analysis",
      "\u062A\u062D\u0644\u06CC\u0644 \u0622\u0641\u0644\u0627\u06CC\u0646": "Offline analysis",
      "\u062A\u062D\u0644\u06CC\u0644 \u0639\u0645\u06CC\u0642\u060C \u0645\u0648\u062A\u0648\u0631 \u0642\u062F\u0631\u062A\u0645\u0646\u062F": "Deep analysis, powerful engine",
      "\u062F\u0631 \u062D\u0627\u0644 \u0628\u0631\u0631\u0633\u06CC \u0645\u0648\u062A\u0648\u0631\u2026": "Checking engine\u2026",
      "\u062D\u0627\u0644\u062A \u062A\u062D\u0644\u06CC\u0644": "Analysis mode",
      "\u062D\u0627\u0644\u062A \u0628\u0627\u0632\u06CC": "Play mode",
      "\u062A\u0646\u0638\u06CC\u0645\u0627\u062A": "Settings",
      "\u0630\u062E\u06CC\u0631\u0647": "Save",
      "\u0628\u0627\u0632\u06AF\u0634\u062A \u0628\u0647 \u0645\u0648\u0642\u0639\u06CC\u062A \u0641\u0639\u0644\u06CC": "Back to current position",
      "\u0628\u0627\u0632\u06AF\u0634\u062A \u0628\u0647 \u0628\u0627\u0632\u06CC": "Back to game",
      "\u062C\u062F\u06CC\u062F": "New",
      "\u0627\u0628\u062A\u062F\u0627": "Start",
      "\u0642\u0628\u0644\u06CC": "Prev",
      "\u0628\u0639\u062F\u06CC": "Next",
      "\u067E\u0627\u06CC\u0627\u0646": "End",
      "\u062A\u0648\u0642\u0641": "Pause",
      "\u0641\u0644\u0634\u200C\u0647\u0627": "Arrows",
      "\u062A\u062D\u0644\u06CC\u0644": "Analysis",
      "\u062A\u0627\u0631\u06CC\u062E\u0686\u0647": "History",
      "\u062A\u062D\u0644\u06CC\u0644 \u0645\u0648\u062A\u0648\u0631": "Engine analysis",
      "\u0639\u0645\u0642": "Depth",
      "\u0646\u06A9\u062A\u0647 \u0633\u0631\u06CC\u0639": "Quick Tip",
      "\u062D\u0631\u06A9\u062A\u200C\u0647\u0627\u06CC \u067E\u06CC\u0634\u0646\u0647\u0627\u062F\u06CC \u0645\u0648\u062A\u0648\u0631 \u0631\u0627 \u0628\u0631\u0631\u0633\u06CC \u06A9\u0646\u06CC\u062F \u062A\u0627 \u0628\u0647\u062A\u0631\u06CC\u0646 \u0627\u062F\u0627\u0645\u0647 \u0631\u0627 \u067E\u06CC\u062F\u0627 \u06A9\u0646\u06CC\u062F.": "Try exploring the best moves suggested by the engine.",
      "\u0646\u0645\u0648\u062F\u0627\u0631 \u0627\u0631\u0632\u06CC\u0627\u0628\u06CC": "Evaluation graph",
      "\u0646\u0645\u0648\u062F\u0627\u0631 \u0627\u0631\u0632\u06CC\u0627\u0628\u06CC \u0628\u0627\u0632\u06CC": "Game evaluation graph",
      "\u0627\u0641\u062A\u062A\u0627\u062D\u06CC\u0647": "Opening",
      "MultiPV \xB7 3 \u062E\u0637 \u0628\u0631\u062A\u0631": "MultiPV \xB7 top 3 lines",
      "\u062A\u0627\u0631\u06CC\u062E\u0686\u0647 \u062D\u0631\u06A9\u062A\u0647\u0627": "Move history",
      "\u0628\u0631\u0627\u06CC \u0645\u0634\u0627\u0647\u062F\u0647 \u0645\u0648\u0642\u0639\u06CC\u062A \u06A9\u0644\u06CC\u06A9 \u06A9\u0646\u06CC\u062F": "Click a move to view the position",
      "\u062A\u062D\u0644\u06CC\u0644 \u0628\u0627\u0632\u06CC": "Game analysis",
      "\u062D\u0627\u0644\u062A": "Mode",
      "\u0633\u0631\u06CC\u0639": "Fast",
      "\u062F\u0642\u06CC\u0642": "Deep",
      "\u0634\u0631\u0648\u0639 \u062A\u062D\u0644\u06CC\u0644": "Start analysis",
      "\u0628\u0627\u0632\u06CC\u200C\u0647\u0627\u06CC \u0630\u062E\u06CC\u0631\u0647\u200C\u0634\u062F\u0647": "Saved games",
      "0 \u0628\u0627\u0632\u06CC": "0 games",
      "\u0630\u062E\u06CC\u0631\u0647 \u0628\u0627\u0632\u06CC \u0641\u0639\u0644\u06CC": "Save current game",
      "\u0648\u0627\u0631\u062F \u06A9\u0631\u062F\u0646 PGN": "Import PGN",
      "\u062C\u0647\u062A \u0635\u0641\u062D\u0647": "Board orientation",
      "\u0646\u0645\u0627\u06CC\u0634 \u062A\u062E\u062A\u0647": "Board display",
      "\u062A\u0631\u062C\u06CC\u062D\u0627\u062A": "Preferences",
      "\u0686\u06CC\u062F\u0645\u0627\u0646\u060C \u0631\u0646\u06AF\u060C \u067E\u0648\u0633\u062A\u0647 \u0648 \u062C\u0632\u0626\u06CC\u0627\u062A \u062A\u062E\u062A\u0647.": "Layout, colours, theme and board details.",
      "\u0635\u0641\u062D\u0647\u060C \u0635\u062F\u0627 \u0648 \u0646\u06AF\u0647\u062F\u0627\u0631\u06CC \u0646\u0634\u0633\u062A.": "Screen, sound and session.",
      "\u0642\u062F\u0631\u062A\u060C \u0631\u0646\u06AF \u0648 \u0631\u0641\u062A\u0627\u0631 \u0628\u0627\u0632\u06CC.": "Strength, colour and play behaviour.",
      "\u067E\u06CC\u0634\u200C\u062D\u0631\u06A9\u062A (Premove)": "Premove",
      "\u0627\u062C\u0627\u0632\u0647\u0654 \u0622\u0645\u0627\u062F\u0647\u200C\u06A9\u0631\u062F\u0646 \u062D\u0631\u06A9\u062A \u067E\u06CC\u0634 \u0627\u0632 \u0646\u0648\u0628\u062A \u0634\u0645\u0627": "Queue a move before your turn",
      "\u062D\u0627\u0644\u062A \u0646\u0645\u0627\u06CC\u0634": "Layout",
      "\u0627\u0633\u062A\u0627\u0646\u062F\u0627\u0631\u062F": "Standard",
      "\u0641\u0634\u0631\u062F\u0647": "Compact",
      "\u062A\u0626\u0627\u062A\u0631 (\u062A\u0645\u0631\u06A9\u0632)": "Theater (focus)",
      "\u062A\u0626\u0627\u062A\u0631": "Theater",
      "\u062E\u0631\u0648\u062C \u0627\u0632 \u062A\u0645\u0631\u06A9\u0632": "Exit focus",
      "\u0631\u0646\u06AF \u0628\u0627\u0632\u06CC\u06A9\u0646 (\u0645\u0647\u0631\u0647 \u067E\u0627\u06CC\u06CC\u0646 \u0635\u0641\u062D\u0647)": "Player color (side at the bottom)",
      "\u0633\u0641\u06CC\u062F \u062F\u0631 \u067E\u0627\u06CC\u06CC\u0646": "White at the bottom",
      "\u0633\u06CC\u0627\u0647 \u062F\u0631 \u067E\u0627\u06CC\u06CC\u0646": "Black at the bottom",
      "\u0631\u0646\u06AF \u0647\u062F\u0641 \u062A\u062D\u0644\u06CC\u0644": "Analysis target color",
      "\u0633\u0641\u06CC\u062F": "White",
      "\u0633\u06CC\u0627\u0647": "Black",
      "\u067E\u0648\u0633\u062A\u0647\u0654 \u062A\u062E\u062A\u0647 \u0648 \u0645\u0647\u0631\u0647\u200C\u0647\u0627": "Board and piece theme",
      "\u067E\u0648\u0633\u062A\u0647\u0654 \u0642\u0628\u0644\u06CC (Staunton)": "Legacy theme (Staunton)",
      "\u0628\u0627\u0631\u06AF\u0630\u0627\u0631\u06CC \u0645\u0648\u0642\u0639\u06CC\u062A (FEN)": "Load position (FEN)",
      "\u0628\u0627\u0631\u06AF\u0630\u0627\u0631\u06CC \u0645\u0648\u0642\u0639\u06CC\u062A": "Load position",
      "FEN \u0631\u0627 \u0648\u0627\u0631\u062F \u06A9\u0646\u06CC\u062F \u062A\u0627 \u0645\u0648\u0642\u0639\u06CC\u062A \u0628\u0631\u0627\u06CC \u062A\u062D\u0644\u06CC\u0644 \u0628\u0627\u0631\u06AF\u0630\u0627\u0631\u06CC \u0634\u0648\u062F. \u0634\u0634 \u0641\u06CC\u0644\u062F \u0644\u0627\u0632\u0645 \u0627\u0633\u062A.": "Enter a FEN to load a position for analysis. Six fields are required.",
      "\u0628\u0627\u0631\u06AF\u0630\u0627\u0631\u06CC": "Load",
      "\u062A\u0648\u0631\u0646\u0645\u0646\u062A (\u0633\u06CC\u0627\u0647 \u0648 \u06A9\u0631\u0645)": "Tournament (black & cream)",
      "\u0627\u0642\u06CC\u0627\u0646\u0648\u0633 (\u0622\u0628\u06CC \u0648 \u06A9\u0631\u0645)": "Ocean (blue & cream)",
      "\u0627\u0633\u0644\u06CC\u062A (\u0622\u0628\u06CC \u0648 \u062E\u0627\u06A9\u0633\u062A\u0631\u06CC)": "Slate (blue & gray)",
      "\u0633\u06CC\u0633\u062A\u0645": "System",
      "\u062D\u0627\u0644\u062A \u0631\u0646\u06AF\u06CC": "Colour theme",
      "\u067E\u06CC\u0631\u0648\u06CC \u0627\u0632 \u0633\u06CC\u0633\u062A\u0645": "Follow system",
      "\u0631\u0648\u0634\u0646": "Light",
      "\u062A\u0627\u0631\u06CC\u06A9": "Dark",
      "\u0645\u062E\u062A\u0635\u0627\u062A \u062E\u0627\u0646\u0647\u200C\u0647\u0627": "Board coordinates",
      "\u0628\u0631\u062C\u0633\u062A\u0647\u200C\u06A9\u0631\u062F\u0646 \u0622\u062E\u0631\u06CC\u0646 \u062D\u0631\u06A9\u062A": "Highlight last move",
      "\u0627\u0646\u06CC\u0645\u06CC\u0634\u0646 \u062D\u0631\u06A9\u062A \u0645\u0647\u0631\u0647\u200C\u0647\u0627": "Piece animations",
      "\u0628\u0631\u062F": "Wins",
      "\u0628\u0627\u062E\u062A": "Losses",
      "\u062A\u0633\u0627\u0648\u06CC": "Draws",
      "\u0628\u0627\u0632\u06CC": "Games",
      "\u0645\u0633\u0627\u0648\u06CC": "Draw",
      "\u0631\u0627\u0647\u0646\u0645\u0627": "Hint",
      "\u067E\u0633\u200C\u06AF\u06CC\u0631\u06CC \u062D\u0631\u06A9\u062A": "Takeback",
      "\u062A\u0633\u0644\u06CC\u0645": "Resign",
      "\u0628\u0627\u0632\u06CC \u0645\u062C\u062F\u062F": "Rematch",
      "\u0631\u0648\u0634\u0646 \u0645\u0627\u0646\u062F\u0646 \u0635\u0641\u062D\u0647 \u0647\u0646\u06AF\u0627\u0645 \u062A\u062D\u0644\u06CC\u0644 \u0628\u0627\u0632\u06CC": "Keep the screen awake during game analysis",
      "\u0635\u062F\u0627\u06CC \u062D\u0631\u06A9\u062A \u0645\u0647\u0631\u0647\u200C\u0647\u0627": "Piece move sounds",
      "\u0622\u0632\u0645\u0627\u06CC\u0634 \u0635\u062F\u0627": "Test sound",
      "\u062F\u0631 \u062D\u0627\u0644 \u0628\u0631\u0631\u0633\u06CC\u2026": "Checking\u2026",
      "\u0628\u0627\u0632\u06CC \u0628\u0627 \u0645\u0648\u062A\u0648\u0631": "Play against the engine",
      "\u062D\u0627\u0644\u062A \u0628\u0627\u0632\u06CC \u0628\u0627 \u0642\u062F\u0631\u062A \u0645\u0633\u062A\u0642\u0644": "Play mode with independent strength",
      "\u0646\u0648\u0639 \u0628\u0627\u0632\u06CC": "Game type",
      "\u0627\u0646\u0633\u0627\u0646 \u062F\u0631 \u0645\u0642\u0627\u0628\u0644 \u0627\u0646\u0633\u0627\u0646": "Human vs human",
      "\u0627\u0646\u0633\u0627\u0646 \u062F\u0631 \u0645\u0642\u0627\u0628\u0644 \u0645\u0648\u062A\u0648\u0631": "Human vs engine",
      "\u0631\u0646\u06AF \u0628\u0627\u0632\u06CC\u06A9\u0646 \u0627\u0646\u0633\u0627\u0646\u06CC": "Human player color",
      "\u0642\u062F\u0631\u062A \u0628\u0627\u0632\u06CC\u06A9\u0646 (\u0633\u0637\u062D \u0647\u062F\u0641 \u062A\u0642\u0631\u06CC\u0628\u06CC)": "Player strength (approximate target)",
      "\u0642\u062F\u0631\u062A \u062D\u0631\u06CC\u0641 (\u0633\u0637\u062D \u0647\u062F\u0641 \u062A\u0642\u0631\u06CC\u0628\u06CC)": "Opponent strength (approximate target)",
      "\u062A\u0648\u0642\u0641 \u062C\u0633\u062A\u062C\u0648\u06CC \u0628\u0627\u0632\u06CC": "Stop game search",
      "\u0634\u0631\u0648\u0639 \u0628\u0627\u0632\u06CC \u062C\u062F\u06CC\u062F": "Start a new game",
      "\u0631\u0646\u06AF \u0645\u0647\u0631\u0647\u200C\u0647\u0627 \u0648 \u0632\u0645\u0627\u0646 \u0628\u0627\u0632\u06CC \u0631\u0627 \u0627\u0646\u062A\u062E\u0627\u0628 \u06A9\u0646\u06CC\u062F\u061B \u0635\u0641\u062D\u0647 \u0628\u0631\u0627\u0633\u0627\u0633 \u0631\u0646\u06AF \u062C\u0647\u062A\u200C\u06AF\u06CC\u0631\u06CC \u0645\u06CC\u200C\u0634\u0648\u062F.": "Choose your side and time control; the board follows your color.",
      "\u0628\u0627\u0632\u06CC \u0628\u0627 \u0645\u0647\u0631\u0647 \u0633\u0641\u06CC\u062F": "Play as White",
      "\u0628\u0627\u0632\u06CC \u0628\u0627 \u0645\u0647\u0631\u0647 \u0633\u06CC\u0627\u0647": "Play as Black",
      "\u0642\u062F\u0631\u062A \u0627\u062E\u062A\u06CC\u0627\u0631\u06CC \u0647\u0631 \u0631\u0646\u06AF \u0628\u0631\u0627\u06CC \u0628\u0627\u0632\u06CC \u0628\u0627 \u0645\u0648\u062A\u0648\u0631\u061B \u0627\u06AF\u0631 \u062A\u063A\u06CC\u06CC\u0631\u06CC \u0646\u062F\u0647\u06CC\u062F\u060C \u062A\u0646\u0638\u06CC\u0645 \u0641\u0639\u0644\u06CC \u062D\u0641\u0638 \u0645\u06CC\u200C\u0634\u0648\u062F.": "Optional strength per color for engine games; leave unchanged to keep current settings.",
      "\u0642\u062F\u0631\u062A \u0645\u0647\u0631\u0647\u200C\u0647\u0627\u06CC \u0633\u0641\u06CC\u062F": "White strength",
      "\u0642\u062F\u0631\u062A \u0645\u0647\u0631\u0647\u200C\u0647\u0627\u06CC \u0633\u06CC\u0627\u0647": "Black strength",
      "\u0632\u0645\u0627\u0646 \u0628\u0627\u0632\u06CC": "Time control",
      "1 \u062F\u0642\u06CC\u0642\u0647": "1 min",
      "3 \u062F\u0642\u06CC\u0642\u0647": "3 min",
      "5 \u062F\u0642\u06CC\u0642\u0647": "5 min",
      "10 \u062F\u0642\u06CC\u0642\u0647": "10 min",
      "15 \u062F\u0642\u06CC\u0642\u0647": "15 min",
      "\u0632\u0645\u0627\u0646 \u0633\u0641\u0627\u0631\u0634\u06CC": "Custom time",
      "\u0632\u0645\u0627\u0646 \u0633\u0641\u0627\u0631\u0634\u06CC (\u062F\u0642\u06CC\u0642\u0647)": "Custom time (minutes)",
      "\u0627\u0641\u0632\u0627\u06CC\u0634 \u0632\u0645\u0627\u0646 \u067E\u0633 \u0627\u0632 \u0647\u0631 \u062D\u0631\u06A9\u062A (\u062B\u0627\u0646\u06CC\u0647) \u2014 \u0645\u062B\u0644\u0627\u064B 3+2 \u06CC\u0639\u0646\u06CC 3 \u062F\u0642\u06CC\u0642\u0647 \u0648 2 \u062B\u0627\u0646\u06CC\u0647": "Increment per move (seconds) \u2014 e.g. 3+2 means 3 minutes with a 2-second increment",
      "\u0644\u063A\u0648": "Cancel",
      "\u0627\u0631\u062A\u0642\u0627\u06CC \u0633\u0631\u0628\u0627\u0632": "Pawn promotion",
      "\u0645\u0647\u0631\u0647 \u0645\u0648\u0631\u062F \u0646\u0638\u0631 \u0631\u0627 \u0627\u0646\u062A\u062E\u0627\u0628 \u06A9\u0646\u06CC\u062F.": "Choose a piece.",
      "\u0648\u0632\u06CC\u0631": "Queen",
      "\u0631\u062E": "Rook",
      "\u0641\u06CC\u0644": "Bishop",
      "\u0627\u0633\u0628": "Knight",
      "\u0646\u0627\u0645 \u0628\u0627\u0632\u06CC\u06A9\u0646\u0627\u0646 \u0648 \u0646\u062A\u06CC\u062C\u0647 \u062F\u0631 PGN \u0648 \u0641\u0647\u0631\u0633\u062A \u0628\u0627\u0632\u06CC\u200C\u0647\u0627 \u0630\u062E\u06CC\u0631\u0647 \u0645\u06CC\u200C\u0634\u0648\u062F.": "Player names and the result are saved in the PGN and game list.",
      "\u0646\u0627\u0645 \u0628\u0627\u0632\u06CC (\u0627\u062E\u062A\u06CC\u0627\u0631\u06CC)": "Game name (optional)",
      "\u0628\u0627\u0632\u06CC\u06A9\u0646 \u0633\u0641\u06CC\u062F": "White player",
      "\u0628\u0627\u0632\u06CC\u06A9\u0646 \u0633\u06CC\u0627\u0647": "Black player",
      "\u0646\u062A\u06CC\u062C\u0647": "Result",
      "\u0646\u0627\u0645\u0634\u062E\u0635 (*)": "Unknown (*)",
      "\u067E\u06CC\u0631\u0648\u0632\u06CC \u0633\u0641\u06CC\u062F (1-0)": "White wins (1-0)",
      "\u067E\u06CC\u0631\u0648\u0632\u06CC \u0633\u06CC\u0627\u0647 (0-1)": "Black wins (0-1)",
      "\u062A\u0633\u0627\u0648\u06CC (1/2-1/2)": "Draw (1/2-1/2)",
      "\u0628\u0627\u0632\u06CC\u200C\u0647\u0627\u06CC \u062A\u06A9\u0631\u0627\u0631\u06CC \u0628\u0647\u200C\u0635\u0648\u0631\u062A \u062E\u0648\u062F\u06A9\u0627\u0631 \u0630\u062E\u06CC\u0631\u0647 \u0646\u0645\u06CC\u200C\u0634\u0648\u0646\u062F.": "Duplicate games are not saved automatically.",
      "\u062A\u063A\u06CC\u06CC\u0631 \u0646\u0627\u0645 \u0628\u0627\u0632\u06CC": "Rename game",
      "\u0646\u0627\u0645 \u062C\u062F\u06CC\u062F \u0628\u0627\u0632\u06CC": "New game name",
      "\u0630\u062E\u06CC\u0631\u0647 \u0646\u0627\u0645": "Save name",
      "\u062A\u0623\u06CC\u06CC\u062F \u062D\u0630\u0641": "Confirm deletion",
      "\u0622\u06CC\u0627 \u0627\u0632 \u062D\u0630\u0641 \u0627\u06CC\u0646 \u0628\u0627\u0632\u06CC \u0627\u0637\u0645\u06CC\u0646\u0627\u0646 \u062F\u0627\u0631\u06CC\u062F\u061F": "Are you sure you want to delete this game?",
      "\u062D\u0630\u0641": "Delete"
    }).map(([fa, en]) => [normalize(fa), en])
  );
  var STATIC_ATTRS = Object.fromEntries(
    Object.entries({
      "\u0645\u0646\u0648": "Menu",
      "\u0645\u0646\u0648\u06CC \u0627\u0635\u0644\u06CC": "Main menu",
      "\u062A\u0646\u0638\u06CC\u0645\u0627\u062A": "Settings",
      "\u062D\u0627\u0644\u062A \u0646\u0645\u0627\u06CC\u0634": "Layout",
      "\u062E\u0631\u0648\u062C \u0627\u0632 \u062D\u0627\u0644\u062A \u062A\u0645\u0631\u06A9\u0632": "Exit focus mode",
      "\u0630\u062E\u06CC\u0631\u0647 \u0628\u0627\u0632\u06CC \u0641\u0639\u0644\u06CC": "Save current game",
      "\u0627\u0648\u0644\u06CC\u0646 \u062D\u0631\u06A9\u062A": "First move",
      "\u062D\u0631\u06A9\u062A \u0642\u0628\u0644\u06CC": "Previous move",
      "\u062D\u0631\u06A9\u062A \u0628\u0639\u062F\u06CC": "Next move",
      "\u0622\u062E\u0631\u06CC\u0646 \u062D\u0631\u06A9\u062A": "Last move",
      "\u0627\u0628\u0632\u0627\u0631\u0647\u0627\u06CC \u0628\u0627\u0632\u06CC \u0648 \u062A\u062D\u0644\u06CC\u0644": "Game and analysis tools",
      "\u0634\u0631\u0648\u0639 \u0628\u0627\u0632\u06CC \u062C\u062F\u06CC\u062F": "Start a new game",
      "\u0627\u0628\u062A\u062F\u0627\u06CC \u0628\u0627\u0632\u06CC": "Start of game",
      "\u0627\u0646\u062A\u0647\u0627\u06CC \u0628\u0627\u0632\u06CC": "End of game",
      "\u062A\u0648\u0642\u0641 \u06CC\u0627 \u0627\u062F\u0627\u0645\u0647 \u0633\u0627\u0639\u062A": "Pause or resume the clock",
      "\u0646\u0645\u0627\u06CC\u0634 \u06CC\u0627 \u0645\u062E\u0641\u06CC \u06A9\u0631\u062F\u0646 \u0641\u0644\u0634\u200C\u0647\u0627": "Show or hide arrows",
      "\u0646\u0645\u0627\u06CC\u0634 \u06CC\u0627 \u0645\u062E\u0641\u06CC \u06A9\u0631\u062F\u0646 \u062A\u062D\u0644\u06CC\u0644": "Show or hide analysis",
      "\u0646\u0645\u0627\u06CC\u0634 \u06CC\u0627 \u0645\u062E\u0641\u06CC \u06A9\u0631\u062F\u0646 \u062A\u0627\u0631\u06CC\u062E\u0686\u0647": "Show or hide history",
      "\u0639\u0645\u0642 \u062A\u062D\u0644\u06CC\u0644 \u0645\u0648\u062A\u0648\u0631": "Engine search depth",
      "\u067E\u0646\u0644\u200C\u0647\u0627\u06CC \u06A9\u0646\u0627\u0631 \u062A\u062E\u062A\u0647": "Side panels",
      "\u067E\u06CC\u0634\u200C\u0646\u0645\u0627\u06CC\u0634 \u067E\u0648\u0633\u062A\u0647\u0654 \u062A\u062E\u062A\u0647": "Board theme preview",
      "\u0645\u062B\u0644\u0627\u064B \u0628\u0627\u0632\u06CC 26 \u0646\u0648\u0627\u0645\u0628\u0631 2026": "e.g. Game of 26 November 2026"
    }).map(([fa, en]) => [normalize(fa), en])
  );
  var textOriginals = /* @__PURE__ */ new WeakMap();
  var attrOriginals = /* @__PURE__ */ new WeakMap();
  function translateTextNode(node2, lang2) {
    var _a, _b, _c, _d;
    let original = textOriginals.get(node2);
    if (original === void 0) {
      original = node2.data;
      textOriginals.set(node2, original);
    }
    if (lang2 === "fa") {
      if (node2.data !== original) node2.data = original;
      return;
    }
    const translated = STATIC_EN[normalize(original)];
    if (!translated) return;
    const lead = (_b = (_a = original.match(/^\s*/)) == null ? void 0 : _a[0]) != null ? _b : "";
    const tail = (_d = (_c = original.match(/\s*$/)) == null ? void 0 : _c[0]) != null ? _d : "";
    if (node2.data !== lead + translated + tail) node2.data = lead + translated + tail;
  }
  function translateAttributes(element, lang2) {
    const names = ["title", "aria-label", "placeholder"];
    let originals = attrOriginals.get(element);
    if (!originals) {
      originals = {};
      for (const name of names) {
        const value = element.getAttribute(name);
        if (value) originals[name] = value;
      }
      attrOriginals.set(element, originals);
    }
    for (const name of names) {
      const original = originals[name];
      if (!original) continue;
      if (lang2 === "fa") {
        element.setAttribute(name, original);
        continue;
      }
      const translated = STATIC_ATTRS[normalize(original)];
      if (translated) element.setAttribute(name, translated);
    }
  }
  function walkStatic(node2, lang2) {
    if (node2.nodeType === 3) {
      translateTextNode(node2, lang2);
      return;
    }
    if (node2.nodeType !== 1) return;
    const element = node2;
    translateAttributes(element, lang2);
    for (const child of Array.from(element.childNodes)) walkStatic(child, lang2);
  }
  function applyStaticLanguage(lang2) {
    try {
      const root = document.documentElement;
      root.lang = lang2;
      root.dir = lang2 === "fa" ? "rtl" : "ltr";
      walkStatic(document.body, lang2);
    } catch (e2) {
    }
  }

  // web/quality.ts
  var QUALITY_LABELS = {
    brilliant: "\u062F\u0631\u062E\u0634\u0627\u0646",
    best: "\u0628\u0647\u062A\u0631\u06CC\u0646",
    excellent: "\u0639\u0627\u0644\u06CC",
    good: "\u062E\u0648\u0628",
    inaccuracy: "\u0646\u0627\u062F\u0642\u06CC\u0642",
    mistake: "\u0627\u0634\u062A\u0628\u0627\u0647",
    blunder: "\u0627\u0634\u062A\u0628\u0627\u0647 \u0628\u0632\u0631\u06AF",
    "missed-win": "\u0641\u0631\u0635\u062A \u0628\u0631\u062F \u0627\u0632\u062F\u0633\u062A\u0631\u0641\u062A\u0647",
    book: "\u062A\u0626\u0648\u0631\u06CC",
    forced: "\u0627\u062C\u0628\u0627\u0631\u06CC"
  };
  var QUALITY_LABELS_EN = {
    brilliant: "Brilliant",
    best: "Best",
    excellent: "Excellent",
    good: "Good",
    inaccuracy: "Inaccuracy",
    mistake: "Mistake",
    blunder: "Blunder",
    "missed-win": "Missed win",
    book: "Book",
    forced: "Forced"
  };
  function qualityLabel(quality, lang2 = "fa") {
    return lang2 === "fa" ? QUALITY_LABELS[quality] : QUALITY_LABELS_EN[quality];
  }
  function qualityClass(quality) {
    return "q-".concat(quality);
  }

  // web/components/MoveList.tsx
  function MoveButton({ move, lang: lang2 }) {
    return /* @__PURE__ */ u2("button", { class: "move ".concat(move.current ? "current" : ""), "data-ply": move.ply, children: [
      move.marker ? /* @__PURE__ */ u2("span", { class: "move-marker ".concat(qualityClass(move.marker)), title: qualityLabel(move.marker, lang2), children: "\u25CF" }) : null,
      move.san
    ] });
  }
  function MoveList({ rows, lang: lang2 = "fa" }) {
    if (rows.length === 0) {
      return /* @__PURE__ */ u2("div", { class: "empty", children: T2(lang2, "\u0647\u0646\u0648\u0632 \u062D\u0631\u06A9\u062A\u06CC \u062B\u0628\u062A \u0646\u0634\u062F\u0647 \u0627\u0633\u062A.", "No moves yet.") });
    }
    return /* @__PURE__ */ u2(S, { children: rows.map((row) => /* @__PURE__ */ u2("div", { class: "move-row", children: [
      /* @__PURE__ */ u2("span", { class: "move-no", children: [
        row.moveNumber,
        "."
      ] }),
      row.white ? /* @__PURE__ */ u2(MoveButton, { move: row.white, lang: lang2 }) : /* @__PURE__ */ u2("span", {}),
      row.black ? /* @__PURE__ */ u2(MoveButton, { move: row.black, lang: lang2 }) : /* @__PURE__ */ u2("span", {})
    ] }, row.moveNumber)) });
  }

  // web/components/PlayerBar.tsx
  var AVATARS = { b: "\u265F", w: "\u2659" };
  function PlayerBar({ side: side2, name, clock: clock2, state, sideLabel = "" }) {
    return /* @__PURE__ */ u2(S, { children: [
      /* @__PURE__ */ u2("span", { class: "avatar ".concat(side2 === "b" ? "black" : "white", "-avatar"), children: AVATARS[side2] }),
      /* @__PURE__ */ u2("div", { class: "player-info", children: [
        /* @__PURE__ */ u2("strong", { children: name }),
        sideLabel ? /* @__PURE__ */ u2("span", { class: "player-side", children: sideLabel }) : null
      ] }),
      state ? /* @__PURE__ */ u2("span", { class: "player-state", children: state }) : null,
      /* @__PURE__ */ u2("span", { class: "player-time", "data-clock": side2, dir: "ltr", children: clock2 })
    ] });
  }

  // web/sideTabs.ts
  var SIDE_TABS = [
    { id: "analysis", label: "\u062A\u062D\u0644\u06CC\u0644", labelEn: "Analysis", icon: "\u265E" },
    { id: "history", label: "\u062D\u0631\u06A9\u062A\u200C\u0647\u0627", labelEn: "Moves", icon: "\u2630" },
    { id: "review", label: "\u0645\u0631\u0648\u0631", labelEn: "Review", icon: "\u25D4" },
    { id: "saved", label: "\u0628\u0627\u0632\u06CC\u200C\u0647\u0627", labelEn: "Games", icon: "\u25A4" },
    { id: "settings", label: "\u062A\u0646\u0638\u06CC\u0645\u0627\u062A", labelEn: "Settings", icon: "\u2699" }
  ];
  var SIDE_PANEL_IDS = {
    analysis: "analysis-panel",
    history: "history-panel",
    review: "game-analysis-panel",
    saved: "saved-panel",
    settings: "settings-panel"
  };
  function isSideTab(value) {
    return SIDE_TABS.some((tab) => tab.id === value);
  }

  // web/components/SideNav.tsx
  function SideNav({
    active,
    onSelect,
    lang: lang2 = "fa"
  }) {
    return /* @__PURE__ */ u2(S, { children: SIDE_TABS.map((tab) => {
      const selected = tab.id === active;
      return /* @__PURE__ */ u2(
        "button",
        {
          type: "button",
          class: selected ? "side-nav-item active" : "side-nav-item",
          "data-side-nav": tab.id,
          "aria-current": selected ? "page" : void 0,
          onClick: () => onSelect(tab.id),
          children: [
            /* @__PURE__ */ u2("span", { class: "side-nav-icon", "aria-hidden": "true", children: tab.icon }),
            /* @__PURE__ */ u2("span", { class: "side-nav-label", children: lang2 === "fa" ? tab.label : tab.labelEn })
          ]
        }
      );
    }) });
  }

  // web/components/SideTabs.tsx
  function SideTabs({
    active,
    onSelect,
    lang: lang2 = "fa"
  }) {
    return /* @__PURE__ */ u2(S, { children: SIDE_TABS.map((tab) => {
      const selected = tab.id === active;
      return /* @__PURE__ */ u2(
        "button",
        {
          type: "button",
          role: "tab",
          id: "side-tab-".concat(tab.id),
          class: selected ? "side-tab active" : "side-tab",
          "aria-selected": String(selected),
          "aria-controls": SIDE_PANEL_IDS[tab.id],
          tabIndex: selected ? 0 : -1,
          onClick: () => onSelect(tab.id),
          children: [
            /* @__PURE__ */ u2("span", { class: "side-tab-icon", "aria-hidden": "true", children: tab.icon }),
            /* @__PURE__ */ u2("span", { children: lang2 === "fa" ? tab.label : tab.labelEn })
          ]
        }
      );
    }) });
  }

  // web/components/StatusLine.tsx
  function StatusLine({ text: text2 }) {
    return /* @__PURE__ */ u2(S, { children: text2 });
  }

  // web/components/Toolbar.tsx
  function Toolbar({
    view,
    actions,
    lang: lang2 = "fa"
  }) {
    const text2 = (fa, en) => T2(lang2, fa, en);
    return /* @__PURE__ */ u2(S, { children: [
      /* @__PURE__ */ u2("div", { class: "toolbar-group nav-group", children: [
        /* @__PURE__ */ u2(
          "button",
          {
            id: "btn-new",
            type: "button",
            title: text2("\u0634\u0631\u0648\u0639 \u0628\u0627\u0632\u06CC \u062C\u062F\u06CC\u062F", "Start a new game"),
            onClick: actions.newGame,
            children: [
              /* @__PURE__ */ u2("span", { class: "toolbar-icon", "aria-hidden": "true", children: /* @__PURE__ */ u2("svg", { viewBox: "0 0 24 24", children: [
                /* @__PURE__ */ u2("circle", { cx: "12", cy: "12", r: "8" }),
                /* @__PURE__ */ u2("path", { d: "M12 8v8M8 12h8" })
              ] }) }),
              /* @__PURE__ */ u2("small", { children: text2("\u062C\u062F\u06CC\u062F", "New") })
            ]
          }
        ),
        /* @__PURE__ */ u2(
          "button",
          {
            id: "btn-start",
            type: "button",
            title: text2("\u0627\u0628\u062A\u062F\u0627\u06CC \u0628\u0627\u0632\u06CC", "Start of game"),
            disabled: view.nav.first,
            onClick: actions.first,
            children: [
              /* @__PURE__ */ u2("span", { class: "toolbar-icon", "aria-hidden": "true", children: /* @__PURE__ */ u2("svg", { viewBox: "0 0 24 24", children: [
                /* @__PURE__ */ u2("path", { d: "M6 6v12" }),
                /* @__PURE__ */ u2("path", { d: "M18 7l-8 5 8 5z" })
              ] }) }),
              /* @__PURE__ */ u2("small", { children: text2("\u0627\u0628\u062A\u062F\u0627", "Start") })
            ]
          }
        ),
        /* @__PURE__ */ u2(
          "button",
          {
            id: "btn-prev",
            type: "button",
            title: text2("\u062D\u0631\u06A9\u062A \u0642\u0628\u0644\u06CC", "Previous move"),
            disabled: view.nav.prev,
            onClick: actions.prev,
            children: [
              /* @__PURE__ */ u2("span", { class: "toolbar-icon", "aria-hidden": "true", children: /* @__PURE__ */ u2("svg", { viewBox: "0 0 24 24", children: /* @__PURE__ */ u2("path", { d: "M15 6l-6 6 6 6" }) }) }),
              /* @__PURE__ */ u2("small", { children: text2("\u0642\u0628\u0644\u06CC", "Prev") })
            ]
          }
        ),
        /* @__PURE__ */ u2(
          "button",
          {
            id: "btn-next",
            type: "button",
            title: text2("\u062D\u0631\u06A9\u062A \u0628\u0639\u062F\u06CC", "Next move"),
            disabled: view.nav.next,
            onClick: actions.next,
            children: [
              /* @__PURE__ */ u2("span", { class: "toolbar-icon", "aria-hidden": "true", children: /* @__PURE__ */ u2("svg", { viewBox: "0 0 24 24", children: /* @__PURE__ */ u2("path", { d: "M9 6l6 6-6 6" }) }) }),
              /* @__PURE__ */ u2("small", { children: text2("\u0628\u0639\u062F\u06CC", "Next") })
            ]
          }
        ),
        /* @__PURE__ */ u2(
          "button",
          {
            id: "btn-current",
            type: "button",
            title: text2("\u0627\u0646\u062A\u0647\u0627\u06CC \u0628\u0627\u0632\u06CC", "End of game"),
            disabled: view.nav.last,
            onClick: actions.last,
            children: [
              /* @__PURE__ */ u2("span", { class: "toolbar-icon", "aria-hidden": "true", children: /* @__PURE__ */ u2("svg", { viewBox: "0 0 24 24", children: [
                /* @__PURE__ */ u2("path", { d: "M18 6v12" }),
                /* @__PURE__ */ u2("path", { d: "M6 7l8 5-8 5z" })
              ] }) }),
              /* @__PURE__ */ u2("small", { children: text2("\u067E\u0627\u06CC\u0627\u0646", "End") })
            ]
          }
        )
      ] }),
      /* @__PURE__ */ u2("div", { class: "toolbar-group toggle-group", children: [
        /* @__PURE__ */ u2(
          "button",
          {
            id: "btn-clock",
            type: "button",
            title: text2("\u062A\u0648\u0642\u0641 \u06CC\u0627 \u0627\u062F\u0627\u0645\u0647 \u0633\u0627\u0639\u062A", "Pause or resume the clock"),
            "aria-pressed": String(view.clockRunning),
            class: view.clockRunning ? "on" : "",
            disabled: view.clockDisabled,
            onClick: actions.toggleClock,
            children: [
              /* @__PURE__ */ u2("span", { id: "clock-icon", class: "toolbar-glyph", "aria-hidden": "true", children: view.clockIcon }),
              /* @__PURE__ */ u2("small", { id: "clock-action", children: view.clockAction })
            ]
          }
        ),
        /* @__PURE__ */ u2(
          "button",
          {
            id: "btn-arrows",
            type: "button",
            title: text2("\u0646\u0645\u0627\u06CC\u0634 \u06CC\u0627 \u0645\u062E\u0641\u06CC \u06A9\u0631\u062F\u0646 \u0641\u0644\u0634\u200C\u0647\u0627", "Show or hide arrows"),
            "aria-pressed": String(view.showArrows),
            class: view.showArrows ? "on" : "",
            onClick: actions.toggleArrows,
            children: [
              /* @__PURE__ */ u2("span", { class: "toolbar-icon", "aria-hidden": "true", children: /* @__PURE__ */ u2("svg", { viewBox: "0 0 24 24", children: [
                /* @__PURE__ */ u2("path", { d: "M5 19L19 5" }),
                /* @__PURE__ */ u2("path", { d: "M10 5h9v9" })
              ] }) }),
              /* @__PURE__ */ u2("small", { children: text2("\u0641\u0644\u0634\u200C\u0647\u0627", "Arrows") })
            ]
          }
        ),
        /* @__PURE__ */ u2(
          "button",
          {
            id: "btn-analysis",
            type: "button",
            title: text2("\u0646\u0645\u0627\u06CC\u0634 \u067E\u0646\u0644 \u062A\u062D\u0644\u06CC\u0644", "Open analysis panel"),
            "aria-pressed": String(view.analysisActive),
            class: view.analysisActive ? "on" : "",
            onClick: actions.openAnalysis,
            children: [
              /* @__PURE__ */ u2("span", { class: "toolbar-icon", "aria-hidden": "true", children: /* @__PURE__ */ u2("svg", { viewBox: "0 0 24 24", children: /* @__PURE__ */ u2("path", { d: "M5 19v-7M12 19V5M19 19v-5" }) }) }),
              /* @__PURE__ */ u2("small", { children: text2("\u062A\u062D\u0644\u06CC\u0644", "Analysis") })
            ]
          }
        ),
        /* @__PURE__ */ u2(
          "button",
          {
            id: "btn-history",
            type: "button",
            title: text2("\u0646\u0645\u0627\u06CC\u0634 \u067E\u0646\u0644 \u062D\u0631\u06A9\u062A\u200C\u0647\u0627", "Open move history"),
            "aria-pressed": String(view.historyActive),
            class: view.historyActive ? "on" : "",
            onClick: actions.openHistory,
            children: [
              /* @__PURE__ */ u2("span", { class: "toolbar-icon", "aria-hidden": "true", children: /* @__PURE__ */ u2("svg", { viewBox: "0 0 24 24", children: /* @__PURE__ */ u2("path", { d: "M9 6h10M9 12h10M9 18h10M4 6h.01M4 12h.01M4 18h.01" }) }) }),
              /* @__PURE__ */ u2("small", { children: text2("\u062A\u0627\u0631\u06CC\u062E\u0686\u0647", "History") })
            ]
          }
        )
      ] })
    ] });
  }

  // web/moveSound.ts
  var SOUND_KEY = "chessai.moveSounds";
  var SOUND_VOLUME = 0.82;
  function storedPreference() {
    try {
      return localStorage.getItem(SOUND_KEY) !== "off";
    } catch (e2) {
      return true;
    }
  }
  var enabled = storedPreference();
  var moveAudio = null;
  var captureAudio = null;
  function getSounds() {
    if (typeof window === "undefined" || typeof Audio === "undefined") return null;
    if (!moveAudio) {
      moveAudio = new Audio("/assets/sounds/move.mp3");
      moveAudio.preload = "auto";
      moveAudio.volume = SOUND_VOLUME;
    }
    if (!captureAudio) {
      captureAudio = new Audio("/assets/sounds/capture.mp3");
      captureAudio.preload = "auto";
      captureAudio.volume = SOUND_VOLUME;
    }
    return [moveAudio, captureAudio];
  }
  function moveSoundsEnabled() {
    return enabled;
  }
  function prepareMoveSound() {
    if (!enabled) return;
    const sounds = getSounds();
    if (!sounds) return;
    for (const sound of sounds) {
      sound.load();
    }
  }
  function setMoveSoundsEnabled(value) {
    enabled = value;
    try {
      localStorage.setItem(SOUND_KEY, value ? "on" : "off");
    } catch (e2) {
    }
    if (value) prepareMoveSound();
  }
  function playMoveSound(capture = false) {
    if (!enabled) return;
    const sounds = getSounds();
    if (!sounds) return;
    const sound = capture ? sounds[1] : sounds[0];
    try {
      sound.pause();
      sound.currentTime = 0;
      sound.volume = SOUND_VOLUME;
      void sound.play().catch(() => void 0);
    } catch (e2) {
    }
  }
  if (typeof window !== "undefined") {
    window.addEventListener("pointerdown", prepareMoveSound, { passive: true });
    window.addEventListener("touchstart", prepareMoveSound, { passive: true });
    window.addEventListener("keydown", prepareMoveSound);
  }

  // web/boardPattern.ts
  function isLightSquare(fileIndex, rank2) {
    return (fileIndex + rank2) % 2 === 0;
  }
  function grainClass(fileIndex, rank2) {
    return "grain-".concat((fileIndex * 3 + rank2 * 5) % 4);
  }

  // web/evalView.ts
  var EMPTY_EVAL = { percent: 50, label: "\u2014" };
  function whiteScoreText(score) {
    if (score.kind === "mate") {
      return score.value > 0 ? "+M".concat(Math.abs(score.value)) : "-M".concat(Math.abs(score.value));
    }
    return "".concat(score.value > 0 ? "+" : "").concat((score.value / 100).toFixed(2));
  }
  function whiteScorePercent(score) {
    if (score.kind === "mate") return score.value > 0 ? 94 : 6;
    return Math.max(6, Math.min(94, 50 + score.value * 0.035));
  }
  function scoreText(score, sideToMove2) {
    if (score.kind === "mate") {
      const whiteMate = sideToMove2 === "w" ? score.value : -score.value;
      return {
        white: whiteMate > 0 ? "+M".concat(whiteMate) : "-M".concat(Math.abs(whiteMate)),
        plain: "M".concat(score.value)
      };
    }
    const whiteCp = sideToMove2 === "w" ? score.value : -score.value;
    const sign = whiteCp > 0 ? "+" : "";
    return {
      white: "".concat(sign).concat((whiteCp / 100).toFixed(2)),
      plain: "".concat(score.value > 0 ? "+" : "").concat((score.value / 100).toFixed(2))
    };
  }
  function evalPercent(score, sideToMove2) {
    if (!score) return 50;
    if (score.kind === "mate") {
      const whiteMate = sideToMove2 === "w" ? score.value : -score.value;
      return whiteMate > 0 ? 94 : 6;
    }
    const whiteCp = sideToMove2 === "w" ? score.value : -score.value;
    return Math.max(6, Math.min(94, 50 + whiteCp * 0.035));
  }
  function reviewedEvalView(score) {
    return { percent: whiteScorePercent(score), label: whiteScoreText(score) };
  }
  function engineEvalView(score, sideToMove2) {
    return {
      percent: evalPercent(score, sideToMove2),
      label: scoreText(score, sideToMove2).white
    };
  }

  // web/moveListView.ts
  function moveItem(move, ply, cursor, analysis2) {
    var _a, _b;
    if (!move) return null;
    return {
      ply,
      san: move.san,
      current: cursor === ply,
      marker: (_b = (_a = analysis2 == null ? void 0 : analysis2.moves[ply - 1]) == null ? void 0 : _a.quality) != null ? _b : null
    };
  }
  function moveListRows(moves, cursor, analysis2) {
    const rows = [];
    for (let i2 = 0; i2 < moves.length; i2 += 2) {
      rows.push({
        moveNumber: String(i2 / 2 + 1),
        white: moveItem(moves[i2], i2 + 1, cursor, analysis2),
        black: moveItem(moves[i2 + 1], i2 + 2, cursor, analysis2)
      });
    }
    return rows;
  }

  // web/evalGraph.ts
  var MAX_CP_PAWNS = 8;
  var MATE_VALUE = 10;
  var PAD = 6;
  function evalToPawns(score) {
    if (score.kind === "mate") {
      return score.value === 0 ? 0 : Math.sign(score.value) * MATE_VALUE;
    }
    return Math.max(-MAX_CP_PAWNS, Math.min(MAX_CP_PAWNS, score.value / 100));
  }
  function yFor(value) {
    return 100 - PAD - (value + MATE_VALUE) / (MATE_VALUE * 2) * (100 - PAD * 2);
  }
  function buildEvalGraph(moves) {
    if (moves.length === 0) return null;
    const values = [0, ...moves.map((move) => evalToPawns(move.afterWhite))];
    const points = values.map((value, index) => ({
      ply: index,
      x: index / (values.length - 1) * 100,
      y: yFor(value),
      value
    }));
    const polyline = points.map((point) => "".concat(point.x.toFixed(2), ",").concat(point.y.toFixed(2))).join(" ");
    const baseline = yFor(0).toFixed(2);
    const area = [
      "M".concat(points[0].x.toFixed(2), ",").concat(baseline),
      ...points.map((point) => "L".concat(point.x.toFixed(2), ",").concat(point.y.toFixed(2))),
      "L".concat(points[points.length - 1].x.toFixed(2), ",").concat(baseline),
      "Z"
    ].join(" ");
    return {
      points,
      polyline,
      area,
      min: Math.min(...values),
      max: Math.max(...values)
    };
  }

  // web/arrowGeometry.ts
  var TAIL_GAP = 10;
  var TIP_GAP = 6;
  var HEAD_LENGTH = 40;
  var HEAD_HALF_WIDTH = 17;
  function round2(value) {
    return Math.round(value * 100) / 100;
  }
  function at(point) {
    return "".concat(round2(point.x), ",").concat(round2(point.y));
  }
  function pointFrom(from, to, distance) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const length = Math.hypot(dx, dy) || 1;
    return {
      x: from.x + dx / length * distance,
      y: from.y + dy / length * distance
    };
  }
  function headPolygon(tip, ux, uy) {
    const baseX = tip.x - ux * HEAD_LENGTH;
    const baseY = tip.y - uy * HEAD_LENGTH;
    const px = -uy * HEAD_HALF_WIDTH;
    const py = ux * HEAD_HALF_WIDTH;
    return [
      at(tip),
      at({ x: baseX + px, y: baseY + py }),
      at({ x: baseX - px, y: baseY - py })
    ].join(" ");
  }
  function isKnightVector(from, to) {
    var _a, _b;
    const fileDelta = Math.abs(
      BOARD_FILES.indexOf((_a = to[0]) != null ? _a : "a") - BOARD_FILES.indexOf((_b = from[0]) != null ? _b : "a")
    );
    const rankDelta = Math.abs(Number(to[1]) - Number(from[1]));
    return fileDelta === 1 && rankDelta === 2 || fileDelta === 2 && rankDelta === 1;
  }
  function arrowGeometry(from, to, playerColor2, offset = 0) {
    const a0 = squareCenter(from, playerColor2);
    const b0 = squareCenter(to, playerColor2);
    const dx = b0.x - a0.x;
    const dy = b0.y - a0.y;
    const length = Math.hypot(dx, dy) || 1;
    const ox = -dy / length * offset;
    const oy = dx / length * offset;
    const a2 = { x: a0.x + ox, y: a0.y + oy };
    const b2 = { x: b0.x + ox, y: b0.y + oy };
    let via;
    if (isKnightVector(from, to)) {
      via = Math.abs(dy) > Math.abs(dx) ? { x: a2.x, y: b2.y } : { x: b2.x, y: a2.y };
    }
    const finalFrom = via != null ? via : a2;
    const fdx = b2.x - finalFrom.x;
    const fdy = b2.y - finalFrom.y;
    const finalLength = Math.hypot(fdx, fdy) || 1;
    const ux = fdx / finalLength;
    const uy = fdy / finalLength;
    const tip = { x: b2.x - ux * TIP_GAP, y: b2.y - uy * TIP_GAP };
    const headBase = {
      x: tip.x - ux * HEAD_LENGTH,
      y: tip.y - uy * HEAD_LENGTH
    };
    const tail = via ? pointFrom(a2, via, TAIL_GAP) : pointFrom(a2, b2, TAIL_GAP);
    const path = via ? "M".concat(at(tail), " L").concat(at(via), " L").concat(at(headBase)) : "M".concat(at(tail), " L").concat(at(headBase));
    return {
      x1: a2.x,
      y1: a2.y,
      x2: b2.x,
      y2: b2.y,
      ...via ? { via } : {},
      path,
      head: headPolygon(tip, ux, uy),
      angle: Math.round(Math.atan2(uy, ux) * 180 / Math.PI)
    };
  }
  var SPREAD_STEP = 12;
  function spreadArrowOffsets(moves, playerColor2) {
    const groups = /* @__PURE__ */ new Map();
    moves.forEach((uci, index) => {
      const from = uci.slice(0, 2);
      const to = uci.slice(2, 4);
      if (from.length !== 2 || to.length !== 2) return;
      const { angle } = arrowGeometry(from, to, playerColor2);
      const key = "".concat(from, ":").concat(angle);
      const list = groups.get(key);
      if (list) list.push(index);
      else groups.set(key, [index]);
    });
    const offsets = moves.map(() => 0);
    for (const list of groups.values()) {
      if (list.length < 2) continue;
      list.forEach((index, position) => {
        offsets[index] = (position - (list.length - 1) / 2) * SPREAD_STEP;
      });
    }
    return offsets;
  }

  // web/premove.ts
  function withSideToMove(fen, side2) {
    const parts = fen.trim().split(/\s+/);
    if (parts.length < 4) return null;
    parts[1] = side2;
    parts[3] = "-";
    const view = parts.join(" ");
    try {
      new Chess(view);
      return view;
    } catch (e2) {
      return null;
    }
  }
  function legalUcis(fen, from) {
    try {
      const probe = new Chess(fen);
      const piece = probe.get(from);
      if (!piece || piece.color !== probe.turn()) return [];
      const moves = probe.moves({
        square: from,
        verbose: true
      });
      return moves.map((move) => {
        var _a;
        return "".concat(move.from).concat(move.to).concat((_a = move.promotion) != null ? _a : "");
      });
    } catch (e2) {
      return [];
    }
  }
  function premoveMoves(fen, side2, from) {
    const view = withSideToMove(fen, side2);
    return view ? legalUcis(view, from) : [];
  }
  function premoveUci(fen, from, to) {
    var _a, _b;
    const matches = legalUcis(fen, from).filter(
      (uci) => uci.slice(0, 4) === "".concat(from).concat(to)
    );
    if (matches.length === 0) return null;
    return (_b = (_a = matches.find((uci) => uci.endsWith("q"))) != null ? _a : matches.find((uci) => uci.length === 4)) != null ? _b : matches[0];
  }

  // web/moveKeys.ts
  function moveKeyAction(key) {
    if (key === "ArrowLeft" || key === "ArrowUp") return "prev";
    if (key === "ArrowRight" || key === "ArrowDown") return "next";
    return null;
  }

  // web/messageTranslations.ts
  var MESSAGE_EN = {
    // Dynamic controller/server messages.
    "\u062E\u0637\u0627\u06CC \u0646\u0627\u0645\u0634\u062E\u0635 \u0633\u0631\u0648\u0631 \u0645\u062D\u0644\u06CC.": "Unknown local server error.",
    "\u062F\u0631 \u062D\u0627\u0644 \u0628\u0631\u0631\u0633\u06CC\u2026": "Checking\u2026",
    "\u0628\u0627\u0632\u06CC \u0630\u062E\u06CC\u0631\u0647\u200C\u0634\u062F\u0647 \u0628\u0627\u0632 \u0634\u062F. \u0645\u06CC\u200C\u062A\u0648\u0627\u0646\u06CC\u062F \u062D\u0631\u06A9\u0627\u062A \u0631\u0627 \u0628\u0627\u0632\u0628\u06CC\u0646\u06CC \u06A9\u0646\u06CC\u062F.": "Saved game opened. You can review the moves.",
    "\u0627\u06CC\u0646 \u0628\u0627\u0632\u06CC \u062A\u0645\u0627\u0645 \u0634\u062F\u0647 \u0627\u0633\u062A\u061B \u0642\u0627\u0628\u0644 \u0627\u062F\u0627\u0645\u0647 \u0646\u06CC\u0633\u062A. \u0622\u0646\u0631\u0627 \u0628\u0627\u0632\u0628\u06CC\u0646\u06CC \u06A9\u0646\u06CC\u062F.": "This game is finished and cannot be resumed. Review it instead.",
    "\u0628\u0627\u0632\u06CC \u0630\u062E\u06CC\u0631\u0647\u200C\u0634\u062F\u0647 \u0627\u0632 \u0622\u062E\u0631\u06CC\u0646 position \u0627\u062F\u0627\u0645\u0647 \u0645\u06CC\u200C\u06CC\u0627\u0628\u062F.": "The saved game resumes from its last position.",
    "\u0647\u06CC\u0686 \u062D\u0631\u06A9\u062A\u06CC \u0628\u0631\u0627\u06CC \u0630\u062E\u06CC\u0631\u0647 \u0648\u062C\u0648\u062F \u0646\u062F\u0627\u0631\u062F.": "There are no moves to save.",
    "\u0630\u062E\u06CC\u0631\u0647 \u0628\u0627\u0632\u06CC \u0646\u0627\u0645\u0648\u0641\u0642 \u0628\u0648\u062F.": "Saving the game failed.",
    "\u062A\u063A\u06CC\u06CC\u0631 \u062C\u062F\u06CC\u062F\u06CC \u0628\u0631\u0627\u06CC \u0630\u062E\u06CC\u0631\u0647 \u0648\u062C\u0648\u062F \u0646\u062F\u0627\u0631\u062F\u061B \u0631\u06A9\u0648\u0631\u062F \u0642\u0628\u0644\u06CC \u062F\u0633\u062A\u200C\u0646\u062E\u0648\u0631\u062F\u0647 \u0645\u0627\u0646\u062F.": "Nothing new to save; the previous record was left unchanged.",
    "\u0627\u062F\u0627\u0645\u0647\u0654 \u0628\u0627\u0632\u06CC \u0630\u062E\u06CC\u0631\u0647 \u0648 \u0622\u062E\u0631\u06CC\u0646 \u0648\u0636\u0639\u06CC\u062A \u0628\u0647\u200C\u0631\u0648\u0632\u0631\u0633\u0627\u0646\u06CC \u0634\u062F.": "The game was saved and its latest state updated.",
    "\u0628\u0627\u0632\u06CC \u062D\u0627\u0644\u062A \u0628\u0627\u0632\u06CC \u0630\u062E\u06CC\u0631\u0647 \u0634\u062F.": "The play-mode game was saved.",
    "\u0628\u0627\u0632\u06CC \u0630\u062E\u06CC\u0631\u0647 \u0634\u062F. \u062A\u062D\u0644\u06CC\u0644 \u0628\u0627\u0632\u06CC \u0641\u0639\u0644\u06CC \u062F\u0631 \u062D\u0627\u0641\u0638\u0647 \u0628\u0648\u062F\u061B \u0628\u0631\u0627\u06CC \u067E\u06CC\u0648\u0646\u062F \u0622\u0646 \u0628\u0647 \u0628\u0627\u0632\u06CC \u0630\u062E\u06CC\u0631\u0647\u200C\u0634\u062F\u0647\u060C \u0628\u0627\u0632\u06CC \u0631\u0627 \u0628\u0627\u0632 \u06A9\u0646\u06CC\u062F \u0648 \u062F\u0648\u0628\u0627\u0631\u0647 \u062A\u062D\u0644\u06CC\u0644 \u0631\u0627 \u0622\u063A\u0627\u0632 \u06A9\u0646\u06CC\u062F.": "Game saved. The current analysis was only in memory; open the saved game and start the analysis again to link it.",
    "\u0628\u0627\u0632\u06CC \u0628\u0627 \u0645\u0648\u0641\u0642\u06CC\u062A \u0630\u062E\u06CC\u0631\u0647 \u0634\u062F.": "Game saved successfully.",
    "\u0628\u0627\u0632\u06CC \u062D\u0630\u0641 \u0634\u062F.": "Game deleted.",
    "\u0641\u0627\u06CC\u0644 PGN \u0635\u0627\u062F\u0631 \u0634\u062F.": "PGN file exported.",
    "\u0641\u0627\u06CC\u0644 PGN \u0628\u06CC\u0634 \u0627\u0632 \u062D\u062F \u0628\u0632\u0631\u06AF \u0627\u0633\u062A.": "The PGN file is too large.",
    "\u0648\u0627\u0631\u062F \u06A9\u0631\u062F\u0646 PGN \u0646\u0627\u0645\u0648\u0641\u0642 \u0628\u0648\u062F.": "PGN import failed.",
    "\u0646\u0627\u0645 \u0628\u0627\u0632\u06CC \u0628\u0647\u200C\u0631\u0648\u0632\u0631\u0633\u0627\u0646\u06CC \u0634\u062F.": "Game name updated.",
    "\u062A\u063A\u06CC\u06CC\u0631 \u0646\u0627\u0645 \u0628\u0627\u0632\u06CC \u0646\u0627\u0645\u0648\u0641\u0642 \u0628\u0648\u062F.": "Renaming the game failed.",
    "\u062A\u062D\u0644\u06CC\u0644 \u06A9\u0627\u0645\u0644 \u0634\u062F\u060C \u0627\u0645\u0627 \u0630\u062E\u06CC\u0631\u0647\u0654 \u0646\u062A\u06CC\u062C\u0647 \u0646\u0627\u0645\u0648\u0641\u0642 \u0628\u0648\u062F\u061B \u0646\u062A\u06CC\u062C\u0647 \u0641\u0642\u0637 \u062F\u0631 \u062D\u0627\u0641\u0638\u0647 \u0627\u0633\u062A.": "Analysis finished, but saving the result failed; it exists only in memory.",
    "\u062A\u062D\u0644\u06CC\u0644 \u0645\u062A\u0648\u0642\u0641 \u0634\u062F \u0648 \u0646\u062A\u06CC\u062C\u0647\u200C\u0627\u06CC \u0630\u062E\u06CC\u0631\u0647 \u0646\u0634\u062F.": "Analysis stopped without saving a result.",
    "\u0647\u06CC\u0686 \u062D\u0631\u06A9\u062A\u06CC \u0628\u0631\u0627\u06CC \u062A\u062D\u0644\u06CC\u0644 \u0648\u062C\u0648\u062F \u0646\u062F\u0627\u0631\u062F.": "There are no moves to analyze.",
    "\u0634\u0631\u0648\u0639 \u062A\u062D\u0644\u06CC\u0644 \u0628\u0627\u0632\u06CC \u0646\u0627\u0645\u0648\u0641\u0642 \u0628\u0648\u062F.": "Starting game analysis failed.",
    "\u062F\u0631 \u062D\u0627\u0644\u062A \u0628\u0627\u0632\u0628\u06CC\u0646\u06CC \u0646\u0645\u06CC\u200C\u062A\u0648\u0627\u0646 \u062D\u0631\u06A9\u062A \u062C\u062F\u06CC\u062F \u0632\u062F. \u0627\u0628\u062A\u062F\u0627 \u0628\u0647 \u0628\u0627\u0632\u06CC \u062C\u062F\u06CC\u062F \u0628\u0627\u0632\u06AF\u0631\u062F\u06CC\u062F.": "You cannot make a new move while reviewing. Return to a new game first.",
    "\u0634\u0631\u0648\u0639 \u062C\u0633\u062A\u062C\u0648\u06CC \u0628\u0627\u0632\u06CC \u0646\u0627\u0645\u0648\u0641\u0642 \u0628\u0648\u062F.": "Starting the game search failed.",
    "\u062C\u0633\u062A\u062C\u0648 \u0646\u062A\u06CC\u062C\u0647\u200C\u0627\u06CC \u0646\u062F\u0627\u062F.": "The search returned no result.",
    "\u062D\u0631\u06A9\u062A \u0627\u0646\u062A\u062E\u0627\u0628\u200C\u0634\u062F\u0647 \u0642\u0627\u0646\u0648\u0646\u06CC \u0646\u0628\u0648\u062F \u0648 \u0627\u062C\u0631\u0627 \u0646\u0634\u062F.": "The selected move was not legal and was not played.",
    "\u062C\u0633\u062A\u062C\u0648 \u062A\u0648\u0633\u0637 \u06A9\u0627\u0631\u0628\u0631 \u0645\u062A\u0648\u0642\u0641 \u0634\u062F.": "The search was stopped by the user.",
    " \xB7 \u062A\u0648\u0642\u0641 \u0627\u06CC\u0645\u0646\u06CC \u062F\u0633\u062A\u06AF\u0627\u0647\u060C \u0646\u062A\u06CC\u062C\u0647 \u0646\u0627\u067E\u0627\u06CC\u062F\u0627\u0631": " \xB7 device safety stop, unstable result",
    " \xB7 \u0646\u062A\u06CC\u062C\u0647 \u0646\u0627\u067E\u0627\u06CC\u062F\u0627\u0631": " \xB7 unstable result",
    // Wake lock (server-reported state).
    "\u0642\u0641\u0644 \u0628\u06CC\u062F\u0627\u0631\u06CC \u0635\u0641\u062D\u0647 \u062F\u0631 \u062F\u0633\u062A\u0631\u0633 \u0627\u0633\u062A \u0648 \u0641\u0642\u0637 \u0647\u0646\u06AF\u0627\u0645 \u062A\u062D\u0644\u06CC\u0644 \u0628\u0627\u0632\u06CC \u0641\u0639\u0627\u0644 \u0645\u06CC\u200C\u0634\u0648\u062F.": "Screen wake lock is available and is only used during long game analysis.",
    "\u0642\u0641\u0644 \u0628\u06CC\u062F\u0627\u0631\u06CC \u0635\u0641\u062D\u0647 \u062F\u0631 \u0627\u06CC\u0646 \u062F\u0633\u062A\u06AF\u0627\u0647 \u062F\u0631 \u062F\u0633\u062A\u0631\u0633 \u0646\u06CC\u0633\u062A\u061B \u0628\u0631\u0646\u0627\u0645\u0647 \u0628\u062F\u0648\u0646 \u0622\u0646 \u06A9\u0627\u0631 \u0645\u06CC\u200C\u06A9\u0646\u062F.": "Screen wake lock is unavailable on this device; the app works without it.",
    "\u0642\u0641\u0644 \u0628\u06CC\u062F\u0627\u0631\u06CC \u0635\u0641\u062D\u0647 \u0641\u0639\u0627\u0644 \u0627\u0633\u062A.": "The screen wake lock is active.",
    "\u0642\u0641\u0644 \u0628\u06CC\u062F\u0627\u0631\u06CC \u0622\u0632\u0627\u062F \u0634\u062F (\u062F\u0633\u062A\u0648\u0631 \u0622\u0632\u0627\u062F\u0633\u0627\u0632\u06CC \u0645\u0648\u062C\u0648\u062F \u0646\u0628\u0648\u062F).": "The wake lock was released (no unlock command was available).",
    "\u0642\u0641\u0644 \u0628\u06CC\u062F\u0627\u0631\u06CC \u0635\u0641\u062D\u0647 \u0622\u0632\u0627\u062F \u0634\u062F.": "The screen wake lock was released.",
    "\u0648\u0636\u0639\u06CC\u062A \u0642\u0641\u0644 \u0628\u06CC\u062F\u0627\u0631\u06CC \u062F\u0631 \u062F\u0633\u062A\u0631\u0633 \u0646\u06CC\u0633\u062A\u061B \u062A\u062D\u0644\u06CC\u0644 \u0628\u062F\u0648\u0646 \u0622\u0646 \u0627\u062F\u0627\u0645\u0647 \u0645\u06CC\u200C\u06CC\u0627\u0628\u062F.": "Wake-lock status is unavailable; analysis continues without it.",
    "\u062E\u0637\u0627\u06CC \u0646\u0627\u0645\u0634\u062E\u0635": "unknown error",
    // Server routes.
    "\u0628\u0627\u0632\u06CC \u06CC\u0627\u0641\u062A \u0646\u0634\u062F.": "Game not found.",
    "\u0628\u0627\u0632\u06CC \u062A\u0648\u0633\u0637 \u062F\u0631\u062E\u0648\u0627\u0633\u062A \u062F\u06CC\u06AF\u0631\u06CC \u062A\u063A\u06CC\u06CC\u0631 \u06A9\u0631\u062F.": "The game was changed by another request.",
    "\u0646\u0627\u0645 \u0628\u0627\u0632\u06CC \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u06CC\u0627 \u0628\u06CC\u0634 \u0627\u0632 \u062D\u062F \u0637\u0648\u0644\u0627\u0646\u06CC \u0627\u0633\u062A.": "The game name is invalid or too long.",
    "\u0627\u06CC\u0646 \u0628\u0627\u0632\u06CC \u0642\u0628\u0644\u0627\u064B \u0630\u062E\u06CC\u0631\u0647 \u0634\u062F\u0647 \u0627\u0633\u062A. \u0627\u0632 \u0630\u062E\u06CC\u0631\u0647 \u0645\u062C\u062F\u062F \u062A\u06A9\u0631\u0627\u0631\u06CC \u062C\u0644\u0648\u06AF\u06CC\u0631\u06CC \u0634\u062F.": "This game was already saved; duplicate saving was prevented.",
    "\u062D\u0631\u06A9\u0627\u062A \u0627\u0631\u0633\u0627\u0644\u200C\u0634\u062F\u0647 \u0628\u0627 PGN \u0645\u0637\u0627\u0628\u0642\u062A \u0646\u062F\u0627\u0631\u0646\u062F.": "The submitted moves do not match the PGN.",
    "\u062F\u0631\u062E\u0648\u0627\u0633\u062A \u0627\u0631\u0633\u0627\u0644\u200C\u0634\u062F\u0647 \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A.": "The request is invalid.",
    "\u0631\u0648\u0634 \u062F\u0631\u062E\u0648\u0627\u0633\u062A \u0645\u062C\u0627\u0632 \u0646\u06CC\u0633\u062A.": "This request method is not allowed.",
    "\u0646\u062A\u06CC\u062C\u0647 \u0628\u0627\u0632\u06CC \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A. \u06CC\u06A9\u06CC \u0627\u0632 \u0645\u0642\u0627\u062F\u06CC\u0631 1-0\u060C 0-1\u060C 1/2-1/2 \u06CC\u0627 * \u0627\u0646\u062A\u062E\u0627\u0628 \u06A9\u0646\u06CC\u062F.": "Invalid result. Choose 1-0, 0-1, 1/2-1/2, or *.",
    "\u0634\u0646\u0627\u0633\u0647 \u0628\u0627\u0632\u06CC \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A.": "The game ID is invalid.",
    "\u062A\u062D\u0644\u06CC\u0644 \u0630\u062E\u06CC\u0631\u0647\u200C\u0627\u06CC \u06CC\u0627\u0641\u062A \u0646\u0634\u062F.": "No cached analysis was found.",
    "\u062A\u062D\u0644\u06CC\u0644 \u0630\u062E\u06CC\u0631\u0647\u200C\u0627\u06CC \u0628\u0631\u0627\u06CC \u0627\u06CC\u0646 \u0628\u0627\u0632\u06CC \u06CC\u0627\u0641\u062A \u0646\u0634\u062F.": "No cached analysis was found for this game.",
    "\u0627\u06CC\u0646 \u0628\u0627\u0632\u06CC \u0647\u06CC\u0686 \u062D\u0631\u06A9\u062A\u06CC \u0628\u0631\u0627\u06CC \u062A\u062D\u0644\u06CC\u0644 \u0646\u062F\u0627\u0631\u062F.": "This game has no moves to analyze.",
    // Analysis service and persistence.
    "\u0635\u0641 \u062A\u062D\u0644\u06CC\u0644 \u067E\u0631 \u0627\u0633\u062A.": "The analysis queue is full.",
    "\u0633\u0631\u0648\u06CC\u0633 \u062A\u062D\u0644\u06CC\u0644 \u0628\u0633\u062A\u0647 \u0634\u062F\u0647 \u0627\u0633\u062A.": "The analysis service is closed.",
    "\u062A\u062D\u0644\u06CC\u0644 \u062A\u0648\u0633\u0637 \u06A9\u0627\u0631\u0628\u0631 \u0645\u062A\u0648\u0642\u0641 \u0634\u062F.": "The analysis was stopped by the user.",
    "Stockfish \u06CC\u0627\u0641\u062A \u0646\u0634\u062F. \u0627\u0628\u062A\u062F\u0627 \u0646\u0635\u0628 \u06A9\u0646\u06CC\u062F: pkg install stockfish \u06CC\u0627 \u0645\u0633\u06CC\u0631 \u0631\u0627 \u0628\u0627 CHESSAI_ENGINE_PATH \u0645\u0634\u062E\u0635 \u06A9\u0646\u06CC\u062F.": "Stockfish was not found. Install it, or set its path with CHESSAI_ENGINE_PATH.",
    "\u0633\u0637\u062D \u0642\u062F\u0631\u062A \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A.": "Invalid strength level.",
    "\u0647\u06CC\u0686 \u062D\u0631\u06A9\u062A \u0642\u0627\u0646\u0648\u0646\u06CC \u062F\u0631 \u0627\u06CC\u0646 \u0645\u0648\u0642\u0639\u06CC\u062A \u0648\u062C\u0648\u062F \u0646\u062F\u0627\u0631\u062F.": "There are no legal moves in this position.",
    "\u0647\u06CC\u0686 \u0628\u0633\u062A\u0647\u0654 \u06A9\u0627\u0645\u0644 \u062A\u062D\u0644\u06CC\u0644 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F.": "No complete analysis batch was found.",
    "\u0647\u06CC\u0686 \u06A9\u0627\u0646\u062F\u06CC\u062F\u0627\u06CC \u0642\u0627\u0646\u0648\u0646\u06CC \u0645\u0639\u062A\u0628\u0631\u06CC \u06CC\u0627\u0641\u062A \u0646\u0634\u062F.": "No valid legal candidate was found.",
    "\u062D\u0631\u06A9\u062A \u0627\u0646\u062A\u062E\u0627\u0628\u200C\u0634\u062F\u0647 \u0642\u0627\u0646\u0648\u0646\u06CC \u0646\u0628\u0648\u062F\u061B \u0627\u062C\u0631\u0627 \u0646\u0634\u062F.": "The selected move was not legal and was not played.",
    "\u0645\u0648\u062A\u0648\u0631 \u0647\u06CC\u0686 \u0627\u0631\u0632\u06CC\u0627\u0628\u06CC \u0645\u0639\u062A\u0628\u0631\u06CC \u0628\u0631\u0627\u06CC \u0627\u06CC\u0646 \u0645\u0648\u0642\u0639\u06CC\u062A \u0627\u0631\u0633\u0627\u0644 \u0646\u06A9\u0631\u062F.": "The engine did not send a valid evaluation for this position.",
    "FEN \u062A\u062D\u0644\u06CC\u0644 \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0628\u0648\u062F.": "The analysis FEN was invalid.",
    "\u062A\u062D\u0644\u06CC\u0644 \u0628\u0627\u0632\u06CC \u06A9\u0627\u0645\u0644 \u0646\u0634\u062F\u061B \u0646\u062A\u06CC\u062C\u0647\u200C\u0627\u06CC \u062B\u0628\u062A \u0646\u0634\u062F.": "Game analysis did not complete; no result was saved.",
    "\u0628\u0627\u0632\u06CC \u062F\u0631 \u062D\u06CC\u0646 \u062A\u062D\u0644\u06CC\u0644 \u062A\u063A\u06CC\u06CC\u0631 \u06A9\u0631\u062F\u061B \u0646\u062A\u06CC\u062C\u0647 \u0642\u062F\u06CC\u0645\u06CC \u0630\u062E\u06CC\u0631\u0647 \u0646\u0634\u062F.": "The game changed during analysis; the stale result was not saved.",
    "\u0646\u062A\u06CC\u062C\u0647 \u062A\u062D\u0644\u06CC\u0644 \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A \u0648 \u0630\u062E\u06CC\u0631\u0647 \u0646\u0634\u062F.": "The analysis result was invalid and was not saved.",
    "\u062A\u062D\u0644\u06CC\u0644 \u062C\u062F\u06CC\u062F\u062A\u0631 \u062F\u06CC\u06AF\u0631\u06CC \u0628\u0631\u0627\u06CC \u0627\u06CC\u0646 \u0628\u0627\u0632\u06CC \u0630\u062E\u06CC\u0631\u0647 \u0634\u062F\u0647 \u0627\u0633\u062A.": "A newer analysis was already saved for this game.",
    "\u0646\u062A\u06CC\u062C\u0647 \u062A\u062D\u0644\u06CC\u0644 \u0628\u0627 \u062A\u0646\u0638\u06CC\u0645\u0627\u062A \u062F\u06CC\u06AF\u0631\u06CC \u0627\u06CC\u062C\u0627\u062F \u0634\u062F\u0647 \u0627\u0633\u062A.": "The stored analysis was created with different settings.",
    "\u0646\u062A\u06CC\u062C\u0647 \u062A\u062D\u0644\u06CC\u0644 \u0628\u0627 \u0646\u0633\u062E\u0647 \u062F\u06CC\u06AF\u0631\u06CC \u0627\u0632 \u0645\u0648\u062A\u0648\u0631 \u0627\u06CC\u062C\u0627\u062F \u0634\u062F\u0647 \u0627\u0633\u062A.": "The stored analysis was created with a different engine version.",
    "\u0646\u062A\u06CC\u062C\u0647 \u062A\u062D\u0644\u06CC\u0644 \u0645\u0631\u0628\u0648\u0637 \u0628\u0647 \u0645\u062D\u062A\u0648\u0627\u06CC \u062F\u06CC\u06AF\u0631\u06CC \u0627\u0632 \u0627\u06CC\u0646 \u0628\u0627\u0632\u06CC \u0627\u0633\u062A.": "The stored analysis belongs to different game content.",
    "\u0648\u0631\u0648\u062F\u06CC \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A.": "The input is invalid.",
    "\u0641\u0627\u06CC\u0644 PGN \u062E\u0627\u0644\u06CC \u0627\u0633\u062A.": "The PGN file is empty."
  };
  var MESSAGE_PREFIX_EN = [
    ["\u062E\u0637\u0627 \u062F\u0631 \u0628\u0627\u0631\u06AF\u0630\u0627\u0631\u06CC \u0628\u0627\u0632\u06CC\u200C\u0647\u0627\u06CC \u0630\u062E\u06CC\u0631\u0647\u200C\u0634\u062F\u0647: ", "Error loading saved games: "],
    ["\u062E\u0637\u0627 \u062F\u0631 \u0628\u0627\u0632\u06A9\u0631\u062F\u0646 \u0628\u0627\u0632\u06CC: ", "Error opening game: "],
    ["\u062E\u0637\u0627 \u062F\u0631 \u0627\u062F\u0627\u0645\u0647\u0654 \u0628\u0627\u0632\u06CC: ", "Error resuming game: "],
    ["\u0630\u062E\u06CC\u0631\u0647 \u0628\u0627\u0632\u06CC \u0646\u0627\u0645\u0648\u0641\u0642 \u0628\u0648\u062F: ", "Saving the game failed: "],
    ["\u062E\u0637\u0627 \u062F\u0631 \u062D\u0630\u0641 \u0628\u0627\u0632\u06CC: ", "Error deleting game: "],
    ["\u062E\u0637\u0627 \u062F\u0631 \u0635\u062F\u0648\u0631 PGN: ", "Error exporting PGN: "],
    ["\u0648\u0627\u0631\u062F \u06A9\u0631\u062F\u0646 PGN \u0646\u0627\u0645\u0648\u0641\u0642 \u0628\u0648\u062F: ", "PGN import failed: "],
    ["\u062A\u063A\u06CC\u06CC\u0631 \u0646\u0627\u0645 \u0628\u0627\u0632\u06CC \u0646\u0627\u0645\u0648\u0641\u0642 \u0628\u0648\u062F: ", "Renaming the game failed: "],
    ["\u062E\u0637\u0627 \u062F\u0631 \u062F\u0631\u06CC\u0627\u0641\u062A \u067E\u06CC\u0634\u0631\u0641\u062A \u062A\u062D\u0644\u06CC\u0644: ", "Error fetching analysis progress: "],
    ["\u062E\u0637\u0627 \u062F\u0631 \u062C\u0633\u062A\u062C\u0648\u06CC \u0628\u0627\u0632\u06CC: ", "Game search error: "],
    ["\u0641\u0639\u0627\u0644\u200C\u0633\u0627\u0632\u06CC \u0642\u0641\u0644 \u0628\u06CC\u062F\u0627\u0631\u06CC \u0646\u0627\u0645\u0648\u0641\u0642 \u0628\u0648\u062F: ", "Enabling the wake lock failed: "],
    ["\u0622\u0632\u0627\u062F\u0633\u0627\u0632\u06CC \u0642\u0641\u0644 \u0628\u06CC\u062F\u0627\u0631\u06CC \u0646\u0627\u0645\u0648\u0641\u0642 \u0628\u0648\u062F: ", "Releasing the wake lock failed: "],
    ["\u0646\u062A\u06CC\u062C\u0647 \u062A\u062D\u0644\u06CC\u0644 \u0630\u062E\u06CC\u0631\u0647 \u0646\u0634\u062F: ", "The analysis result could not be saved: "],
    ["\u062A\u0646\u0638\u06CC\u0645\u0627\u062A \u062A\u062D\u0644\u06CC\u0644 \u0632\u0646\u062F\u0647 \u0628\u0627\u0632\u06AF\u0631\u062F\u0627\u0646\u062F\u0647 \u0646\u0634\u062F: ", "Live analysis options could not be restored: "],
    ["PGN \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A \u0648 \u0642\u0627\u0628\u0644 \u062B\u0628\u062A \u0646\u06CC\u0633\u062A. ", "The PGN is invalid and cannot be imported. "]
  ];
  var IMPORTED_MOVES = /^PGN معتبر بود و (\d+) حرکت وارد شد\.$/;
  function normalizeMessage(text2) {
    return text2.replace(/\u064a/g, "\u06CC").replace(/\u0643/g, "\u06A9").replace(/[\u200c\u200e\u200f]/g, "").replace(/\s+/g, " ").trim();
  }
  var NORMALIZED_EN = new Map(
    Object.entries(MESSAGE_EN).map(([fa, en]) => [normalizeMessage(fa), en])
  );
  var NORMALIZED_PREFIXES = MESSAGE_PREFIX_EN.map(
    ([fa, en]) => [normalizeMessage(fa), en]
  );
  function translateMessage(text2, lang2) {
    if (lang2 === "fa" || !text2) return text2;
    const normalized = normalizeMessage(text2);
    const exact = NORMALIZED_EN.get(normalized);
    if (exact) return exact;
    for (const [prefix, english] of NORMALIZED_PREFIXES) {
      if (normalized.startsWith(prefix)) {
        return english + translateMessage(normalized.slice(prefix.length).trim(), lang2);
      }
    }
    const imported = IMPORTED_MOVES.exec(normalized);
    if (imported) return "PGN was valid; ".concat(imported[1], " moves imported.");
    return text2;
  }

  // web/sessionSnapshot.ts
  var SESSION_STORAGE_KEY = "chessai.session.v1";
  var SESSION_VERSION = 1;
  var MAX_PGN_CHARS = 2e5;
  var MAX_TEXT_CHARS = 200;
  var MAX_ID_CHARS = 100;
  var MAX_CURSOR = 1e4;
  var MAX_SNAPSHOT_CHARS = 512e3;
  var RESULTS = /* @__PURE__ */ new Set(["*", "1-0", "0-1", "1/2-1/2"]);
  function record(value) {
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;
    return value;
  }
  function text(value, maxLength) {
    return typeof value === "string" && value.length <= maxLength ? value : null;
  }
  function optionalText(value, maxLength) {
    if (value === null || value === void 0) return null;
    const parsed = text(value, maxLength);
    return parsed && parsed.length > 0 ? parsed : null;
  }
  function idValue(value) {
    if (typeof value !== "string" || value.length === 0 || value.length > MAX_ID_CHARS) {
      return null;
    }
    return value;
  }
  function sideValue(value) {
    return value === "w" || value === "b" ? value : null;
  }
  function booleanValue(value, fallback = false) {
    return typeof value === "boolean" ? value : fallback;
  }
  function integerValue(value, fallback, max) {
    return typeof value === "number" && Number.isInteger(value) ? Math.max(0, Math.min(max, value)) : fallback;
  }
  function resultValue(value) {
    return typeof value === "string" && RESULTS.has(value) ? value : "*";
  }
  function playLevelValue(value) {
    if (value === "max") return "max";
    return typeof value === "number" && isPlayLevel(value) ? value : null;
  }
  function clockValue(value) {
    const saved = normalizeSavedClock(value);
    const source = record(value);
    if (!saved || !source) return null;
    const deadlineAt = typeof source.deadlineAt === "number" && Number.isFinite(source.deadlineAt) ? source.deadlineAt : null;
    const running = source.running === true && deadlineAt !== null;
    return {
      ...saved,
      running,
      deadlineAt: running ? deadlineAt : null
    };
  }
  function reviewValue(value) {
    var _a, _b;
    const source = record(value);
    if (!source) return null;
    const pgn2 = text(source.pgn, MAX_PGN_CHARS);
    const color = sideValue(source.color);
    const savedClock = normalizeSavedClock(source.savedClock);
    if (!pgn2 || !color || !savedClock) return null;
    return {
      pgn: pgn2,
      color,
      savedClock,
      paused: booleanValue(source.paused),
      winner: sideValue(source.winner),
      white: (_a = text(source.white, MAX_TEXT_CHARS)) != null ? _a : "",
      black: (_b = text(source.black, MAX_TEXT_CHARS)) != null ? _b : "",
      result: resultValue(source.result)
    };
  }
  function playValue(value) {
    const source = record(value);
    if (!source) return null;
    const pgn2 = text(source.pgn, MAX_PGN_CHARS);
    const playMode2 = source.playMode === "pvp" ? "pvp" : source.playMode === "ai" ? "ai" : null;
    const playHumanColor2 = sideValue(source.playHumanColor);
    const playPlayerLevel2 = playLevelValue(source.playPlayerLevel);
    const playOpponentLevel2 = playLevelValue(source.playOpponentLevel);
    if (!pgn2 || !playMode2 || !playHumanColor2 || playPlayerLevel2 === null || playOpponentLevel2 === null) {
      return null;
    }
    return {
      pgn: pgn2,
      playGameId: idValue(source.playGameId),
      playMode: playMode2,
      playHumanColor: playHumanColor2,
      playPlayerLevel: playPlayerLevel2,
      playOpponentLevel: playOpponentLevel2,
      resumeClock: normalizeSavedClock(source.resumeClock),
      resumeMoveCount: integerValue(source.resumeMoveCount, 0, MAX_CURSOR)
    };
  }
  function decodeSessionSnapshot(value) {
    var _a, _b, _c;
    const source = record(value);
    if (!source || source.version !== SESSION_VERSION) return null;
    const mode = source.mode;
    if (mode !== "analysis" && mode !== "review" && mode !== "play") return null;
    const pgn2 = source.pgn === null || source.pgn === void 0 ? null : text(source.pgn, MAX_PGN_CHARS);
    if (source.pgn !== null && source.pgn !== void 0 && pgn2 === null) return null;
    const activeGameId2 = idValue(source.activeGameId);
    const play = playValue(source.play);
    const activeSideTab2 = typeof source.activeSideTab === "string" && isSideTab(source.activeSideTab) ? source.activeSideTab : "analysis";
    if (mode === "play") {
      if (!play || activeGameId2 !== null) return null;
    } else if (mode === "review") {
      if (!activeGameId2 || !pgn2 || play !== null) return null;
    } else if (activeGameId2 !== null || play !== null) {
      return null;
    }
    return {
      version: SESSION_VERSION,
      mode,
      pgn: pgn2,
      cursor: integerValue(source.cursor, 0, MAX_CURSOR),
      activeGameId: activeGameId2,
      playGameId: mode === "play" ? (_a = play == null ? void 0 : play.playGameId) != null ? _a : null : null,
      playEnabled: mode === "play",
      playerColor: normalizePlayerColor(source.playerColor),
      savedBoardOrientation: sideValue(source.savedBoardOrientation),
      activeSideTab: activeSideTab2,
      currentSavedName: optionalText(source.currentSavedName, MAX_TEXT_CHARS),
      whiteName: (_b = text(source.whiteName, MAX_TEXT_CHARS)) != null ? _b : "",
      blackName: (_c = text(source.blackName, MAX_TEXT_CHARS)) != null ? _c : "",
      result: resultValue(source.result),
      clock: clockValue(source.clock),
      clockPausedByUser: booleanValue(source.clockPausedByUser),
      clockWinner: sideValue(source.clockWinner),
      clockPausedBeforePlay: booleanValue(source.clockPausedBeforePlay),
      reviewReturn: mode === "review" ? reviewValue(source.reviewReturn) : null,
      play
    };
  }
  function readSessionSnapshot(storage) {
    if (!storage) return null;
    try {
      const raw = storage.getItem(SESSION_STORAGE_KEY);
      if (!raw) return null;
      return decodeSessionSnapshot(JSON.parse(raw));
    } catch (e2) {
      return null;
    }
  }
  function writeSessionSnapshot(storage, snapshot) {
    if (!storage || snapshot.version !== SESSION_VERSION) return false;
    try {
      const raw = JSON.stringify(snapshot);
      if (raw.length > MAX_SNAPSHOT_CHARS) return false;
      storage.setItem(SESSION_STORAGE_KEY, raw);
      return true;
    } catch (e2) {
      return false;
    }
  }
  function clearSessionSnapshot(storage) {
    if (!storage) return;
    try {
      storage.removeItem(SESSION_STORAGE_KEY);
    } catch (e2) {
    }
  }

  // web/statusView.ts
  function statusView(input) {
    var _a;
    const lang2 = (_a = input.lang) != null ? _a : "fa";
    if (input.preview) {
      return {
        text: T2(lang2, "\u062F\u0631 \u062D\u0627\u0644 \u0645\u0634\u0627\u0647\u062F\u0647: ".concat(input.previewTitle), "Previewing: ".concat(input.previewTitle)),
        className: "status preview"
      };
    }
    if (input.clockWinner) {
      return {
        text: T2(
          lang2,
          "\u067E\u0627\u06CC\u0627\u0646 \u0632\u0645\u0627\u0646 \u2014 ".concat(sideName(lang2, input.clockWinner), " \u0628\u0631\u0646\u062F\u0647"),
          "Time out \u2014 ".concat(sideName(lang2, input.clockWinner), " wins")
        ),
        className: "status timeout"
      };
    }
    let text2 = T2(lang2, "\u0646\u0648\u0628\u062A ".concat(sideName(lang2, input.turn)), "".concat(sideName(lang2, input.turn), " to move"));
    if (input.status === "check") {
      text2 = T2(
        lang2,
        "\u06A9\u06CC\u0634 \u2014 \u0646\u0648\u0628\u062A ".concat(sideName(lang2, input.turn)),
        "Check \u2014 ".concat(sideName(lang2, input.turn), " to move")
      );
    } else if (input.status === "checkmate") {
      const winner = input.turn === "w" ? "b" : "w";
      text2 = T2(
        lang2,
        "\u06A9\u06CC\u0634 \u0648 \u0645\u0627\u062A \u2014 ".concat(sideName(lang2, winner), " \u0628\u0631\u0646\u062F\u0647"),
        "Checkmate \u2014 ".concat(sideName(lang2, winner), " wins")
      );
    } else if (input.status === "stalemate") {
      text2 = T2(lang2, "\u067E\u0627\u062A \u2014 \u062A\u0633\u0627\u0648\u06CC", "Stalemate \u2014 Draw");
    } else if (input.status === "draw") {
      text2 = T2(lang2, "\u062A\u0633\u0627\u0648\u06CC", "Draw");
    }
    return { text: text2, className: "status ".concat(input.status) };
  }

  // web/toolbarView.ts
  function toolbarView(input) {
    var _a;
    const lang2 = (_a = input.lang) != null ? _a : "fa";
    const nav = navigationDisabled({
      cursor: input.cursor,
      moveCount: input.moveCount,
      inPreview: input.inPreview,
      locked: input.locked
    });
    const clockDisabled = input.reviewing || input.inPreview || input.clockWinner || input.gameOver;
    const clockRunning = input.clockRunning && !input.paused && !input.clockWinner && !clockDisabled;
    return {
      nav,
      clockDisabled,
      clockRunning,
      clockIcon: clockRunning ? "\u23F8" : "\u25B6",
      clockAction: clockDisabled ? T2(lang2, "\u063A\u06CC\u0631\u0641\u0639\u0627\u0644", "Disabled") : clockRunning ? T2(lang2, "\u062A\u0648\u0642\u0641", "Pause") : T2(lang2, "\u0627\u062F\u0627\u0645\u0647", "Resume"),
      showArrows: input.showArrows,
      analysisActive: input.analysisActive,
      historyActive: input.historyActive
    };
  }

  // web/boardViewModel.ts
  var FILES = "abcdefgh";
  function pieceAt(board, square) {
    var _a, _b, _c, _d;
    const file2 = FILES.indexOf((_a = square[0]) != null ? _a : "a");
    const rank2 = Number((_b = square[1]) != null ? _b : "1");
    return (_d = (_c = board[8 - rank2]) == null ? void 0 : _c[file2]) != null ? _d : null;
  }
  function displayBoard(source, previewFen) {
    if (!previewFen) return source.getBoard();
    const temp = new Chess(previewFen);
    return temp.board().map(
      (row) => row.map(
        (piece) => piece ? { square: piece.square, type: piece.type, color: piece.color } : null
      )
    );
  }
  function kingSquare(board, side2) {
    for (const row of board) {
      for (const piece of row) {
        if ((piece == null ? void 0 : piece.type) === "k" && piece.color === side2) return piece.square;
      }
    }
    return null;
  }
  function boardViewModel(input) {
    const targetSquares = new Set(input.targets.map((move) => move.slice(2, 4)));
    const last = input.preview ? null : input.currentMove;
    const checkSquare = input.preview || !input.inCheck ? null : kingSquare(input.board, input.turn);
    return orderedSquares(input.playerColor).map((square) => {
      var _a, _b;
      const fileIndex = FILES.indexOf((_a = square[0]) != null ? _a : "a");
      const rank2 = Number((_b = square[1]) != null ? _b : "1");
      return {
        square,
        light: isLightSquare(fileIndex, rank2),
        grain: grainClass(fileIndex, rank2),
        piece: pieceAt(input.board, square),
        selected: input.selected === square,
        target: targetSquares.has(square),
        lastMove: Boolean(last && (last.from === square || last.to === square)),
        check: checkSquare === square,
        // Ordered REAL squares; data-square stays the chess square, never a
        // screen position, so touch handling and FEN remain orientation-independent.
        coordinates: coordinateFor(square, input.playerColor)
      };
    });
  }

  // web/session.ts
  function createBoardSession() {
    let selected = null;
    let targets = [];
    let preview = null;
    return {
      get selected() {
        return selected;
      },
      get targets() {
        return targets;
      },
      get previewFen() {
        var _a;
        return (_a = preview == null ? void 0 : preview.fen) != null ? _a : null;
      },
      get previewPv() {
        var _a;
        return (_a = preview == null ? void 0 : preview.pv) != null ? _a : [];
      },
      get previewTitle() {
        var _a;
        return (_a = preview == null ? void 0 : preview.title) != null ? _a : "";
      },
      select(square, nextTargets) {
        selected = square;
        targets = [...nextTargets];
      },
      clearSelection() {
        if (selected === null && targets.length === 0) return;
        selected = null;
        targets = [];
      },
      showPreview(next) {
        preview = next;
        selected = null;
        targets = [];
      },
      exitPreview() {
        if (preview === null) return;
        preview = null;
      }
    };
  }
  function sessionOrientation(input) {
    return input.activeGameId && input.savedBoardOrientation ? input.savedBoardOrientation : input.playerColor;
  }

  // web/app.ts
  var tauriBridge = tauriBridgeFromWindow();
  if (tauriBridge) {
    setApiClient(createTauriApiClient(tauriBridge));
  }
  var game = new ChessGame();
  var el = (id) => document.getElementById(id);
  var boardEl = el("board");
  var boardColumn = el("board-column");
  var sideColumn = el("side-column");
  var sideTabsEl = el("side-tabs");
  var sideNavEl = el("side-nav");
  var statusEl = el("status");
  var engineBadge = el("engine-badge");
  var langSwitch = el("lang-switch");
  var btnMenu = el("btn-menu");
  var appMenu = el("app-menu");
  var btnTopSettings = el("btn-top-settings");
  var blackPlayer = el("player-black");
  var whitePlayer = el("player-white");
  var moveListEl = el("move-list");
  var analysisBody = el("analysis-body");
  var evalWrap = el("eval-wrap");
  var previewBar = el("preview-bar");
  var previewText = el("preview-text");
  var promotionModal = el("promotion-modal");
  var reviewBar = el("review-bar");
  var reviewInfo = el("review-info");
  var btnReviewNew = el("btn-review-new");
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
  var btnSetFen = document.getElementById("btn-set-fen");
  var fenModal = document.getElementById("fen-modal");
  var fenInput = document.getElementById("fen-input");
  var fenError = document.getElementById("fen-error");
  var btnFenLoad = document.getElementById("btn-fen-load");
  var btnFenCancel = document.getElementById("btn-fen-cancel");
  var settingPlayerColor = el("setting-player-color");
  var settingTargetColor = el("setting-target-color");
  var settingBoardSkin = el("setting-board-skin");
  var boardSkinPreview = el("board-skin-preview");
  var settingCoordinates = document.getElementById(
    "setting-coordinates"
  );
  var settingLastMove = document.getElementById(
    "setting-last-move"
  );
  var settingPieceAnimations = document.getElementById(
    "setting-piece-animations"
  );
  var savedStats = document.getElementById("saved-stats");
  var layoutSelect = document.getElementById("layout-select");
  var settingLayoutMode = document.getElementById(
    "setting-layout-mode"
  );
  var settingTheme = document.getElementById(
    "setting-theme"
  );
  var btnExitFocus = document.getElementById("btn-exit-focus");
  var playActions = document.getElementById("play-actions");
  var btnPlayDraw = document.getElementById("btn-play-draw");
  var btnPlayResign = document.getElementById("btn-play-resign");
  var btnPlayRematch = document.getElementById("btn-play-rematch");
  var btnPlayHint = document.getElementById("btn-play-hint");
  var btnPlayTakeback = document.getElementById("btn-play-takeback");
  var settingPlayPremoves = el("setting-play-premoves");
  var playPremoveField = el("play-premove-field");
  var targetFocusBadge = el("target-focus-badge");
  var newGameTime = el("new-game-time");
  var newGameCustom = el("new-game-custom");
  var newGameWhiteLevel = el("new-game-white-level");
  var newGameBlackLevel = el("new-game-black-level");
  var customTimeField = el("custom-time-field");
  var newGameIncrement = el("new-game-increment");
  var timeControlSummary = el("time-control-summary");
  var toolbarEl = el("toolbar");
  var settingWakeLock = el("setting-wake-lock");
  var settingMoveSounds = el("setting-move-sounds");
  var btnTestMoveSound = el("btn-test-move-sound");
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
  var gameAnalysisOpening = document.getElementById(
    "game-analysis-opening"
  );
  var gameAnalysisGraph = document.getElementById(
    "game-analysis-graph"
  );
  var gameAnalysisCurrent = el("game-analysis-current");
  var gameAnalysisMoves = el("game-analysis-moves");
  var boardSession = createBoardSession();
  function applySideTab(tab) {
    activeSideTab = tab;
    for (const [id, panelId] of Object.entries(SIDE_PANEL_IDS)) {
      const panel = document.getElementById(panelId);
      if (panel) panel.hidden = id !== tab;
    }
    const select = (next) => selectSideTab(next);
    R(k(SideTabs, { active: activeSideTab, onSelect: select, lang }), sideTabsEl);
    R(k(SideNav, { active: activeSideTab, onSelect: select, lang }), sideNavEl);
  }
  function focusSidePanel() {
    try {
      if (!window.matchMedia("(max-width: 960px)").matches) return;
      sideColumn.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (e2) {
    }
  }
  function selectSideTab(tab, scroll = false) {
    applySideTab(tab);
    if (scroll) focusSidePanel();
    renderAll();
  }
  function renderLangSwitch() {
    langSwitch.querySelectorAll("[data-lang]").forEach((button) => {
      const active = button.dataset.lang === lang;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
  }
  function applyLanguage(next) {
    lang = next;
    persistLang(lang);
    applyStaticLanguage(lang);
    syncDefaultNames();
    renderLangSwitch();
    fillPlayLevelSelect(settingPlayPlayerLevel, playPlayerLevel);
    fillPlayLevelSelect(settingPlayOpponentLevel, playOpponentLevel);
    const whiteChoice = newGameWhiteLevel.value;
    const blackChoice = newGameBlackLevel.value;
    fillNewGameLevelSelect(newGameWhiteLevel);
    fillNewGameLevelSelect(newGameBlackLevel);
    newGameWhiteLevel.value = whiteChoice;
    newGameBlackLevel.value = blackChoice;
    updatePlayModeUi();
    updateTimeControlUi();
    renderWakeLockStatus();
    applySideTab(activeSideTab);
    renderAll();
    void checkEngineStatus();
  }
  var analysis = null;
  var analyzing = false;
  var showArrows = true;
  var lang = storedLang();
  var activeSideTab = "analysis";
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
    } catch (e2) {
      return "fast";
    }
  }
  var PLAYER_COLOR_KEY = "chessai.playerColor";
  function storedPlayerColor() {
    try {
      return normalizePlayerColor(localStorage.getItem(PLAYER_COLOR_KEY));
    } catch (e2) {
      return "w";
    }
  }
  var preferredPlayerColor = storedPlayerColor();
  var playerColor = preferredPlayerColor;
  var savedBoardOrientation = null;
  function applyBoardOrientation() {
    const orientation = sessionOrientation({ activeGameId, savedBoardOrientation, playerColor });
    boardColumn.classList.toggle("flipped", orientation === "b");
    settingPlayerColor.value = orientation;
  }
  var TARGET_COLOR_KEY = "chessai.targetColor";
  function storedTargetColor(fallback) {
    try {
      const raw = localStorage.getItem(TARGET_COLOR_KEY);
      return raw === "w" || raw === "b" ? raw : fallback;
    } catch (e2) {
      return fallback;
    }
  }
  var targetColor = storedTargetColor(preferredPlayerColor);
  var BOARD_SKIN_KEY = "chessai.boardSkin";
  var BOARD_SKINS = [
    "classic",
    "wooden",
    "tournament",
    "ocean",
    "slate",
    "legacy"
  ];
  function storedBoardSkin() {
    try {
      const raw = localStorage.getItem(BOARD_SKIN_KEY);
      return BOARD_SKINS.includes(raw) ? raw : "classic";
    } catch (e2) {
      return "classic";
    }
  }
  var boardSkin = storedBoardSkin();
  var COORDINATES_KEY = "chessai.showCoordinates";
  var LAST_MOVE_KEY = "chessai.highlightLastMove";
  var ANIMATIONS_KEY = "chessai.pieceAnimations";
  function storedFlag(key, fallback = true) {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? fallback : raw === "1";
    } catch (e2) {
      return fallback;
    }
  }
  var showCoordinates = storedFlag(COORDINATES_KEY);
  var highlightLastMove = storedFlag(LAST_MOVE_KEY);
  var pieceAnimations = storedFlag(ANIMATIONS_KEY);
  function persistFlag(key, value) {
    try {
      localStorage.setItem(key, value ? "1" : "0");
    } catch (e2) {
    }
  }
  function applyBoardDisplay() {
    try {
      document.body.dataset.coordinates = showCoordinates ? "on" : "off";
      document.body.dataset.lastMove = highlightLastMove ? "on" : "off";
      document.body.dataset.pieceAnimations = pieceAnimations ? "on" : "off";
    } catch (e2) {
    }
    if (settingCoordinates) settingCoordinates.checked = showCoordinates;
    if (settingLastMove) settingLastMove.checked = highlightLastMove;
    if (settingPieceAnimations) settingPieceAnimations.checked = pieceAnimations;
  }
  var LAYOUT_KEY = "chessai.layoutMode";
  var LAYOUT_MODES = ["standard", "compact", "theater"];
  function storedLayoutMode() {
    try {
      const raw = localStorage.getItem(LAYOUT_KEY);
      return LAYOUT_MODES.includes(raw) ? raw : "standard";
    } catch (e2) {
      return "standard";
    }
  }
  var layoutMode = storedLayoutMode();
  var layoutBeforeTheater = layoutMode === "compact" ? "compact" : "standard";
  function applyLayoutMode(mode, persist = true) {
    if (mode === "theater" && layoutMode !== "theater") {
      layoutBeforeTheater = layoutMode === "compact" ? "compact" : "standard";
    }
    if (mode !== "theater") layoutBeforeTheater = mode;
    layoutMode = mode;
    try {
      document.body.dataset.layout = mode;
    } catch (e2) {
    }
    if (layoutSelect) layoutSelect.value = mode;
    if (settingLayoutMode) settingLayoutMode.value = mode;
    if (persist) {
      try {
        localStorage.setItem(LAYOUT_KEY, mode);
      } catch (e2) {
      }
    }
  }
  var THEME_KEY = "chessai.theme";
  var THEME_MODES = ["system", "light", "dark"];
  var LIGHT_THEME_QUERY = "(prefers-color-scheme: light)";
  var THEME_META = {
    light: { color: "#f5f6fa", scheme: "light" },
    dark: { color: "#0b0d10", scheme: "dark" }
  };
  function storedTheme() {
    try {
      const raw = localStorage.getItem(THEME_KEY);
      return THEME_MODES.includes(raw) ? raw : "system";
    } catch (e2) {
      return "system";
    }
  }
  function systemPrefersLight() {
    try {
      return typeof window.matchMedia === "function" && window.matchMedia(LIGHT_THEME_QUERY).matches;
    } catch (e2) {
      return false;
    }
  }
  var themeMode = storedTheme();
  function applyTheme(mode = themeMode, persist = true) {
    themeMode = mode;
    const resolved = mode === "light" || mode === "system" && systemPrefersLight() ? "light" : "dark";
    try {
      document.documentElement.dataset.theme = resolved;
      document.documentElement.style.colorScheme = resolved;
      document.querySelectorAll('meta[name="theme-color"]').forEach((node2) => {
        node2.content = THEME_META[resolved].color;
      });
      document.querySelectorAll('meta[name="color-scheme"]').forEach((node2) => {
        node2.content = THEME_META[resolved].scheme;
      });
    } catch (e2) {
    }
    if (settingTheme) settingTheme.value = mode;
    if (persist) {
      try {
        localStorage.setItem(THEME_KEY, mode);
      } catch (e2) {
      }
    }
  }
  try {
    if (typeof window.matchMedia === "function") {
      const query = window.matchMedia(LIGHT_THEME_QUERY);
      const onSystemChange = () => {
        if (themeMode === "system") applyTheme("system", false);
      };
      if (typeof query.addEventListener === "function") {
        query.addEventListener("change", onSystemChange);
      } else {
        query.addListener(onSystemChange);
      }
    }
  } catch (e2) {
  }
  function pieceSrc(color, type) {
    const folder = boardSkin === "legacy" ? "pieces" : boardSkin === "tournament" || boardSkin === "ocean" ? "skins/classic" : boardSkin === "slate" ? "skins/outline" : "skins/".concat(boardSkin);
    return "/assets/".concat(folder, "/").concat(color).concat(type, ".svg");
  }
  var PLAY_ENABLED_KEY = "chessai.play.enabled";
  var PLAY_PLAYER_LEVEL_KEY = "chessai.play.playerLevel";
  var PLAY_OPPONENT_LEVEL_KEY = "chessai.play.opponentLevel";
  var PLAY_HUMAN_COLOR_KEY = "chessai.play.humanColor";
  var PLAY_MODE_KEY = "chessai.play.mode";
  function storedPlayLevel(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === "max") return "max";
      const value = Number(raw);
      return isPlayLevel(value) ? value : fallback;
    } catch (e2) {
      return fallback;
    }
  }
  var playEnabled = false;
  var playGame = null;
  var playReviewGame = null;
  var playOutcome = null;
  var playResignedBy = null;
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
    } catch (e2) {
      return "w";
    }
  }
  var playHumanColor = storedPlayHumanColor();
  function storedPlayMode() {
    try {
      return localStorage.getItem(PLAY_MODE_KEY) === "pvp" ? "pvp" : "ai";
    } catch (e2) {
      return "ai";
    }
  }
  var playMode = storedPlayMode();
  var PREMOVES_KEY = "chessai.play.premoves";
  var playPremovesEnabled = storedFlag(PREMOVES_KEY);
  var premove = null;
  function updatePlayModeUi() {
    settingPlayMode.value = playMode;
    playHumanColorField.hidden = playMode === "pvp";
    settingPlayHumanColor.hidden = playMode === "pvp";
    playPlayerLevelLabel.textContent = playMode === "pvp" ? T2(lang, "\u0642\u062F\u0631\u062A \u0645\u0647\u0631\u0647 \u0633\u0641\u06CC\u062F (\u0633\u0637\u062D \u0647\u062F\u0641 \u062A\u0642\u0631\u06CC\u0628\u06CC)", "White strength (approximate target)") : T2(lang, "\u0642\u062F\u0631\u062A \u0628\u0627\u0632\u06CC\u06A9\u0646 (\u0633\u0637\u062D \u0647\u062F\u0641 \u062A\u0642\u0631\u06CC\u0628\u06CC)", "Player strength (approximate target)");
    playOpponentLevelLabel.textContent = playMode === "pvp" ? T2(lang, "\u0642\u062F\u0631\u062A \u0645\u0647\u0631\u0647 \u0633\u06CC\u0627\u0647 (\u0633\u0637\u062D \u0647\u062F\u0641 \u062A\u0642\u0631\u06CC\u0628\u06CC)", "Black strength (approximate target)") : T2(lang, "\u0642\u062F\u0631\u062A \u062D\u0631\u06CC\u0641 (\u0633\u0637\u062D \u0647\u062F\u0641 \u062A\u0642\u0631\u06CC\u0628\u06CC)", "Opponent strength (approximate target)");
    settingPlayPremoves.checked = playPremovesEnabled;
    playPremoveField.hidden = playMode === "pvp";
  }
  var playBusy = false;
  var playPolling = false;
  var playTimer = null;
  var playSeq = 0;
  var playAutoApply = false;
  var playArrows = [];
  var playArrowFen = null;
  var playMessage = "";
  var playHintMode = false;
  function persistPlayLevel(key, value) {
    try {
      localStorage.setItem(key, String(value));
    } catch (e2) {
    }
  }
  function persistPlayEnabled(enabled2) {
    try {
      localStorage.setItem(PLAY_ENABLED_KEY, enabled2 ? "1" : "0");
    } catch (e2) {
    }
  }
  function playLevelTier(level) {
    if (level === "max") {
      return T2(lang, "\u062D\u062F\u0627\u06A9\u062B\u0631 \u0642\u062F\u0631\u062A Stockfish", "Maximum Stockfish strength");
    }
    if (level < 800) return T2(lang, "\u0645\u0628\u062A\u062F\u06CC", "Beginner");
    if (level < 1200) return T2(lang, "\u0646\u0648\u0622\u0645\u0648\u0632", "Novice");
    if (level < 1600) return T2(lang, "\u0628\u0627\u0634\u06AF\u0627\u0647\u06CC", "Club");
    if (level < 2e3) return T2(lang, "\u0645\u062A\u0648\u0633\u0637", "Intermediate");
    if (level < 2400) return T2(lang, "\u067E\u06CC\u0634\u0631\u0641\u062A\u0647", "Advanced");
    return T2(lang, "\u0627\u0633\u062A\u0627\u062F", "Master");
  }
  function playLevelOption(level) {
    if (level === "max") {
      return '<option value="max">'.concat(playLevelTier(level), "</option>");
    }
    return '<option value="'.concat(level, '">').concat(playLevelTier(level), " \xB7 ").concat(westernDigits(level), "</option>");
  }
  function fillPlayLevelSelect(select, value) {
    select.innerHTML = [...PLAY_LEVELS].map(playLevelOption).join("");
    select.value = String(value);
  }
  function fillNewGameLevelSelect(select) {
    select.innerHTML = '<option value="current">'.concat(T2(lang, "\u062D\u0641\u0638 \u062A\u0646\u0638\u06CC\u0645 \u0641\u0639\u0644\u06CC", "Keep current setting"), "</option>") + [...PLAY_LEVELS].map(playLevelOption).join("");
    select.value = "current";
  }
  function applyNewGameStrengths(humanColor) {
    const whiteValue = newGameWhiteLevel.value;
    const blackValue = newGameBlackLevel.value;
    const chosenLevel = (value) => value === "current" ? null : value === "max" ? "max" : Number(value);
    const whiteLevel = chosenLevel(whiteValue);
    const blackLevel = chosenLevel(blackValue);
    if (playMode === "ai") {
      playHumanColor = humanColor;
      try {
        localStorage.setItem(PLAY_HUMAN_COLOR_KEY, playHumanColor);
      } catch (e2) {
      }
    }
    for (const [side2, level] of [["w", whiteLevel], ["b", blackLevel]]) {
      if (level === null) continue;
      const isHuman = playMode === "ai" && side2 === playHumanColor;
      if (playMode === "pvp" ? side2 === "w" : isHuman) {
        playPlayerLevel = level;
        persistPlayLevel(PLAY_PLAYER_LEVEL_KEY, level);
      } else {
        playOpponentLevel = level;
        persistPlayLevel(PLAY_OPPONENT_LEVEL_KEY, level);
      }
    }
    settingPlayHumanColor.value = playHumanColor;
    settingPlayPlayerLevel.value = String(playPlayerLevel);
    settingPlayOpponentLevel.value = String(playOpponentLevel);
  }
  function playLevelForTurn() {
    var _a;
    const turn = (_a = playGame == null ? void 0 : playGame.snapshot().turn) != null ? _a : "w";
    if (playMode === "pvp") {
      return turn === "w" ? playPlayerLevel : playOpponentLevel;
    }
    return turn === playHumanColor ? playPlayerLevel : playOpponentLevel;
  }
  function takebackPlies() {
    if (!playGame) return 0;
    const moves = playGame.getHistory();
    if (moves.length === 0) return 0;
    if (playMode === "pvp") return 1;
    for (let index = moves.length - 1; index >= 0; index--) {
      if (moves[index].color === playHumanColor) return moves.length - index;
    }
    return 0;
  }
  function playHasFinished() {
    if (!playGame || playReviewGame || playOutcome || clockWinner) return true;
    return playGame.snapshot().isGameOver;
  }
  function playCanHint() {
    if (!playGame || playHasFinished()) return false;
    const turn = playGame.snapshot().turn;
    return playMode === "pvp" || turn === playHumanColor;
  }
  function premoveAllowed() {
    if (!playEnabled || !playGame || !playPremovesEnabled) return false;
    if (playMode !== "ai" || playReviewGame || playOutcome || clockWinner) return false;
    if (boardSession.previewFen) return false;
    const snapshot = playGame.snapshot();
    return !snapshot.isGameOver && snapshot.turn !== playHumanColor;
  }
  function premoveSan() {
    if (!premove) return "";
    const view = playGame ? withSideToMove(playGame.getFen(), playHumanColor) : null;
    const uci = view ? premoveUci(view, premove.from, premove.to) : null;
    if (!view || !uci) return "".concat(premove.from, "\u2013").concat(premove.to);
    try {
      return new Chess(view).move(uciToDescriptor(uci)).san;
    } catch (e2) {
      return "".concat(premove.from, "\u2013").concat(premove.to);
    }
  }
  function cancelPremove() {
    if (!premove) return false;
    premove = null;
    clearSelection();
    playMessage = T2(lang, "\u067E\u06CC\u0634\u200C\u062D\u0631\u06A9\u062A \u0644\u063A\u0648 \u0634\u062F.", "Premove cancelled.");
    return true;
  }
  function queuePremove(from, to) {
    if (!playGame) return false;
    const view = withSideToMove(playGame.getFen(), playHumanColor);
    if (!view || !premoveUci(view, from, to)) return false;
    premove = { from, to };
    clearSelection();
    playMessage = T2(lang, "\u067E\u06CC\u0634\u200C\u062D\u0631\u06A9\u062A \u062B\u0628\u062A \u0634\u062F.", "Premove queued.");
    return true;
  }
  function handlePremoveClick(square) {
    const live = playGame;
    if (!live) return;
    if (premove && premove.to === square && cancelPremove()) {
      renderPlayAll();
      return;
    }
    const selected = boardSession.selected;
    if (selected && queuePremove(selected, square)) {
      renderPlayAll();
      return;
    }
    const piece = pieceAt(live.getBoard(), square);
    if (piece && piece.color === playHumanColor) {
      premove = null;
      boardSession.select(
        square,
        premoveMoves(live.getFen(), playHumanColor, square)
      );
      renderPlayAll();
      return;
    }
    if (premove) {
      premove = null;
      playMessage = T2(lang, "\u067E\u06CC\u0634\u200C\u062D\u0631\u06A9\u062A \u0644\u063A\u0648 \u0634\u062F.", "Premove cancelled.");
    }
    clearSelection();
    renderPlayAll();
  }
  function applyQueuedPremove() {
    const queued = premove;
    premove = null;
    if (!queued || !playGame || playOutcome || clockWinner) return false;
    const snapshot = playGame.snapshot();
    if (snapshot.isGameOver || snapshot.turn !== playHumanColor) return false;
    const uci = premoveUci(playGame.getFen(), queued.from, queued.to);
    if (!uci) {
      playMessage = T2(
        lang,
        "\u067E\u06CC\u0634\u200C\u062D\u0631\u06A9\u062A \u0645\u0645\u06A9\u0646 \u0646\u0628\u0648\u062F \u0648 \u062D\u0630\u0641 \u0634\u062F.",
        "The premove was not possible and was discarded."
      );
      return false;
    }
    const mover = snapshot.turn;
    const applied = playGame.playMove(uci);
    if (!applied.ok) return false;
    animateCapture(applied.move);
    playMoveSound(applied.move.isCapture);
    applyPlayClockForMove(mover);
    playArrows = [];
    clearSelection();
    exitPreview();
    return true;
  }
  function persistTargetColor(color) {
    try {
      localStorage.setItem(TARGET_COLOR_KEY, color);
    } catch (e2) {
    }
  }
  var CLOCK_CONFIG_KEY = "chessai.clockConfig";
  var WAKE_LOCK_KEY = "chessai.wakeLock";
  function storedClockConfig() {
    var _a;
    try {
      return normalizeClockConfig(JSON.parse((_a = localStorage.getItem(CLOCK_CONFIG_KEY)) != null ? _a : "null"));
    } catch (e2) {
      return normalizeClockConfig(null);
    }
  }
  function storedWakeLockEnabled() {
    try {
      return localStorage.getItem(WAKE_LOCK_KEY) === "1";
    } catch (e2) {
      return false;
    }
  }
  function persistClockConfig(config) {
    try {
      localStorage.setItem(CLOCK_CONFIG_KEY, JSON.stringify(config));
    } catch (e2) {
    }
  }
  function persistWakeLockEnabled(enabled2) {
    try {
      localStorage.setItem(WAKE_LOCK_KEY, enabled2 ? "1" : "0");
    } catch (e2) {
    }
  }
  var preferredClockConfig = storedClockConfig();
  var clock = createClock(preferredClockConfig, Date.now());
  var clockPausedByUser = false;
  var clockWinner = null;
  var clockTimer = null;
  var wakeLockEnabled = storedWakeLockEnabled();
  var wakeLockHeld = false;
  var wakeLockDetail = "\u062F\u0631 \u062D\u0627\u0644 \u0628\u0631\u0631\u0633\u06CC\u2026";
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
  var sessionReady = false;
  var sessionSaveTimer = null;
  var lastSessionPayload = null;
  function escapeHtml(value) {
    return value.replace(/[&<>"']/g, (char) => {
      if (char === "&") return "&amp;";
      if (char === "<") return "&lt;";
      if (char === ">") return "&gt;";
      if (char === '"') return "&quot;";
      return "&#39;";
    });
  }
  function westernDigits(value) {
    return String(value).replace(/[\u0660-\u0669\u06f0-\u06f9]/g, (digit) => {
      return String(digit.charCodeAt(0) % 16);
    });
  }
  function colorText(side2) {
    return sideName(lang, side2);
  }
  function focusAdviceText(verdict) {
    if (lang === "fa") return focusAdvice(verdict);
    switch (verdict) {
      case "winning":
        return "Winning path according to Stockfish";
      case "advantage":
        return "Slight edge; best available continuation";
      case "balanced":
        return "Equal position; keep balance and look for chances";
      case "hard":
        return "Difficult position; fight for the best comeback";
      case "lost":
        return "No win found against optimal engine play";
      case "mate-for":
        return "Mate for the target color";
      case "mate-against":
        return "Mate threat; best defense required";
    }
  }
  function focusScoreFor(score, sideToMove2, target) {
    if (lang === "fa") return focusScoreText(score, sideToMove2, target);
    const value = focusValue(score, sideToMove2, target);
    if (score.kind === "mate") {
      const plies = Math.max(1, Math.abs(score.value));
      return "Mate in ".concat(plies, " plies \u2014 ").concat(value > 0 ? "for" : "against", " target");
    }
    return "".concat(value > 0 ? "+" : "").concat((value / 100).toFixed(2));
  }
  function localizeMessage(text2) {
    return translateMessage(text2, lang);
  }
  function formatSavedDate(iso) {
    try {
      return new Intl.DateTimeFormat(lang === "fa" ? "fa-IR" : "en-GB", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      }).format(new Date(iso));
    } catch (e2) {
      return iso;
    }
  }
  function syncDefaultNames() {
    if (["", "\u0633\u0641\u06CC\u062F", "White"].includes(saveWhite.value.trim())) {
      saveWhite.value = T2(lang, "\u0633\u0641\u06CC\u062F", "White");
    }
    if (["", "\u0633\u06CC\u0627\u0647", "Black"].includes(saveBlack.value.trim())) {
      saveBlack.value = T2(lang, "\u0633\u06CC\u0627\u0647", "Black");
    }
  }
  function currentNames() {
    const active = savedGames.find((item) => item.id === activeGameId);
    return {
      white: (active == null ? void 0 : active.white) || saveWhite.value.trim() || T2(lang, "\u0633\u0641\u06CC\u062F", "White"),
      black: (active == null ? void 0 : active.black) || saveBlack.value.trim() || T2(lang, "\u0633\u06CC\u0627\u0647", "Black")
    };
  }
  function reviewText(snapshot) {
    const active = savedGames.find((item) => item.id === activeGameId);
    const ply = snapshot.cursor;
    const move = ply > 0 ? snapshot.moves[ply - 1] : null;
    const moveLabel = move ? "".concat(westernDigits(Math.ceil(ply / 2))).concat(ply % 2 === 1 ? "." : "...", " ").concat(move.san) : T2(lang, "\u0627\u0628\u062A\u062F\u0627\u06CC \u0628\u0627\u0632\u06CC", "Start of game");
    const prefix = active ? T2(
      lang,
      "\u0628\u0627\u0632\u0628\u06CC\u0646\u06CC: ".concat(active.white, " \u2013 ").concat(active.black, " \xB7 ").concat(active.result),
      "Review: ".concat(active.white, " \u2013 ").concat(active.black, " \xB7 ").concat(active.result)
    ) : T2(lang, "\u0628\u0627\u0632\u0628\u06CC\u0646\u06CC PGN", "PGN review");
    return T2(
      lang,
      "".concat(prefix, " \xB7 ").concat(moveLabel, " \xB7 \u062D\u0631\u06A9\u062A ").concat(westernDigits(ply), " \u0627\u0632 ").concat(westernDigits(snapshot.moves.length)),
      "".concat(prefix, " \xB7 ").concat(moveLabel, " \xB7 Move ").concat(westernDigits(ply), " of ").concat(westernDigits(snapshot.moves.length))
    );
  }
  function showSavedMessage(text2, isError = false) {
    savedMessage.textContent = localizeMessage(text2);
    savedMessage.classList.toggle("error", isError);
    savedMessage.hidden = false;
  }
  async function apiErrorMessage(response) {
    var _a;
    try {
      const data = await response.json();
      return (_a = data.error) != null ? _a : "\u062E\u0637\u0627\u06CC \u0646\u0627\u0645\u0634\u062E\u0635 \u0633\u0631\u0648\u0631 \u0645\u062D\u0644\u06CC.";
    } catch (e2) {
      return "\u062E\u0637\u0627\u06CC \u0646\u0627\u0645\u0634\u062E\u0635 \u0633\u0631\u0648\u0631 \u0645\u062D\u0644\u06CC.";
    }
  }
  function showGameAnalysisMessage(text2, isError = false) {
    gameAnalysisMessage.textContent = localizeMessage(text2);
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
    if (stopActive && gameAnalysisProgress.active) void stopGameAnalysis();
    stopGameAnalysisPolling();
    gameAnalysisResult = null;
    gameAnalysisProgress = { ...EMPTY_GAME_ANALYSIS_PROGRESS };
    clearGameAnalysisMessage();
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
    } catch (e2) {
      return moves.join(" ");
    }
  }
  function clearSelection() {
    boardSession.clearSelection();
  }
  function exitPreview() {
    boardSession.exitPreview();
  }
  function clockText(side2) {
    const view = clockView(clock, Date.now());
    return westernDigits(formatClock(side2 === "w" ? view.whiteMs : view.blackMs));
  }
  function updateClockLabels() {
    const view = clockView(clock, Date.now());
    document.querySelectorAll("[data-clock]").forEach((node2) => {
      const side2 = node2.dataset.clock === "b" ? "b" : "w";
      const ms = side2 === "w" ? view.whiteMs : view.blackMs;
      node2.textContent = westernDigits(formatClock(ms));
      node2.classList.toggle("running", view.running && view.active === side2);
      node2.classList.toggle("low", ms <= 2e4 && ms > 0);
      node2.classList.toggle("flagged", ms <= 0);
    });
  }
  function applyClockWinner() {
    if (!clock.winner) return;
    clockWinner = clock.winner;
    clockPausedByUser = true;
    saveResult.value = clockWinner === "w" ? "1-0" : "0-1";
  }
  function applyPlayClockForMove(mover) {
    clock = applyMoveClock(clock, mover, Date.now());
    applyClockWinner();
  }
  function shouldClockRun(snapshot) {
    return !clockWinner && !activeGameId && !boardSession.previewFen && !snapshot.isGameOver && snapshot.cursor === snapshot.moves.length;
  }
  function syncClockActivity(snapshot) {
    if (!shouldClockRun(snapshot) || clockPausedByUser) {
      if (clock.running) clock = pauseClock(clock, Date.now());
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
    if (!clock.running || clock.deadlineAt === null) return;
    const view = clockView(clock, Date.now());
    updateClockLabels();
    if (view.active && (view.active === "w" ? view.whiteMs : view.blackMs) <= 0) {
      flagCurrentClock();
    }
  }
  function startClockTicker() {
    if (clockTimer !== null) return;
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
    timeControlSummary.textContent = T2(
      lang,
      "".concat(westernDigits(Math.round(config.initialSeconds / 60)), " \u062F\u0642\u06CC\u0642\u0647 + ").concat(westernDigits(config.incrementSeconds), " \u062B\u0627\u0646\u06CC\u0647"),
      "".concat(westernDigits(Math.round(config.initialSeconds / 60)), " min + ").concat(westernDigits(config.incrementSeconds), " sec")
    );
  }
  function renderWakeLockStatus(view) {
    if (view) {
      wakeLockHeld = view.held;
      wakeLockDetail = view.detail;
    }
    settingWakeLock.checked = wakeLockEnabled;
    const detail = localizeMessage(wakeLockDetail);
    wakeLockStatus.textContent = wakeLockEnabled ? detail : T2(lang, "\u063A\u06CC\u0631\u0641\u0639\u0627\u0644 \u2014 ".concat(detail), "Disabled \u2014 ".concat(detail));
    wakeLockStatus.className = "wake-lock-status".concat(wakeLockHeld ? " active" : "");
  }
  async function refreshWakeLockStatus() {
    var _a;
    try {
      const response = await api.wakeLockStatus();
      const data = await response.json();
      renderWakeLockStatus((_a = data.wakeLock) != null ? _a : null);
    } catch (e2) {
      wakeLockDetail = "\u0648\u0636\u0639\u06CC\u062A \u0642\u0641\u0644 \u0628\u06CC\u062F\u0627\u0631\u06CC \u062F\u0631 \u062F\u0633\u062A\u0631\u0633 \u0646\u06CC\u0633\u062A\u061B \u062A\u062D\u0644\u06CC\u0644 \u0628\u062F\u0648\u0646 \u0622\u0646 \u0627\u062F\u0627\u0645\u0647 \u0645\u06CC\u06CC\u0627\u0628\u062F.";
      renderWakeLockStatus(null);
    }
  }
  async function setWakeLock(active) {
    if (active && !wakeLockEnabled) return;
    try {
      const response = await api.setWakeLock(active);
      const data = await response.json();
      if (data.wakeLock) renderWakeLockStatus(data.wakeLock);
    } catch (e2) {
    }
  }
  function renderPlayers(snapshot) {
    const turn = snapshot.turn;
    const statusFor = (side2) => snapshot.isCheckmate && turn === side2 ? T2(lang, "\u06A9\u06CC\u0634 \u0648 \u0645\u0627\u062A", "Checkmate") : snapshot.inCheck && turn === side2 ? T2(lang, "\u06A9\u06CC\u0634", "Check") : "";
    const names = currentNames();
    blackPlayer.classList.toggle("active", turn === "b" && !boardSession.previewFen);
    whitePlayer.classList.toggle("active", turn === "w" && !boardSession.previewFen);
    for (const [host, side2, name] of [
      [blackPlayer, "b", names.black],
      [whitePlayer, "w", names.white]
    ]) {
      R(
        k(PlayerBar, {
          side: side2,
          name: westernDigits(name),
          clock: clockText(side2),
          state: statusFor(side2),
          sideLabel: snapshot.turn === side2 ? T2(lang, "\u0646\u0648\u0628\u062A \u0627\u06CC\u0646 \u0645\u0647\u0631\u0647", "To move") : sideName(lang, side2)
        }),
        host
      );
    }
    updateClockLabels();
  }
  function renderStatus(snapshot) {
    const view = statusView({
      preview: boardSession.previewFen !== null,
      previewTitle: boardSession.previewTitle,
      clockWinner,
      turn: snapshot.turn,
      status: snapshot.status,
      lang
    });
    statusEl.className = view.className;
    R(k(StatusLine, { text: view.text }), statusEl);
  }
  var userArrows = [];
  var userArrowFen = null;
  function clearUserArrows() {
    userArrows = [];
    userArrowFen = null;
  }
  function renderUserArrows(fen) {
    if (userArrowFen !== null && userArrowFen !== fen) clearUserArrows();
    if (!showArrows || boardSession.previewFen) return [];
    return userArrows.map(
      (arrow, index) => boardArrow(arrow.from, arrow.to, "#f59e0b", "user-arrow-".concat(index))
    );
  }
  function dismissUserArrows() {
    if (userArrows.length === 0) return;
    clearUserArrows();
    renderAll();
  }
  function markPremoveSquares() {
    var _a, _b;
    if (!premove) return;
    (_a = boardEl.querySelector('[data-square="'.concat(premove.from, '"]'))) == null ? void 0 : _a.classList.add("premove-from");
    (_b = boardEl.querySelector('[data-square="'.concat(premove.to, '"]'))) == null ? void 0 : _b.classList.add("premove-to");
  }
  function renderBoard(snapshot, overlayArrows) {
    var _a, _b;
    const displayGame = playEnabled ? (_a = playReviewGame != null ? playReviewGame : playGame) != null ? _a : game : game;
    const squares = boardViewModel({
      board: displayBoard(displayGame, boardSession.previewFen),
      playerColor,
      selected: boardSession.selected,
      targets: boardSession.targets,
      preview: boardSession.previewFen !== null,
      currentMove: snapshot.currentMoveIndex >= 0 ? (_b = snapshot.moves[snapshot.currentMoveIndex]) != null ? _b : null : null,
      inCheck: snapshot.inCheck,
      turn: snapshot.turn
    });
    R(
      k(Board, {
        squares,
        pieceSrc,
        arrows: [
          ...overlayArrows != null ? overlayArrows : renderArrows(snapshot),
          ...renderUserArrows(snapshot.fen)
        ]
      }),
      boardEl
    );
    markPremoveSquares();
  }
  function boardArrow(from, to, color, marker, offset = 0) {
    return {
      ...arrowGeometry(from, to, playerColor, offset),
      color,
      marker
    };
  }
  function renderArrows(snapshot) {
    if (!showArrows || boardSession.previewFen || !(analysis == null ? void 0 : analysis.ok)) return [];
    const moves = analysisArrowMoves(
      analysis.lines,
      snapshot.fen,
      analysis.fen
    );
    if (moves.length === 0) return [];
    const colors = ["#4ade80", "#facc15", "#60a5fa"];
    const offsets = spreadArrowOffsets(moves, playerColor);
    return moves.map(
      (move, i2) => {
        var _a;
        return boardArrow(
          move.slice(0, 2),
          move.slice(2, 4),
          colors[i2],
          "arrow-".concat(i2),
          (_a = offsets[i2]) != null ? _a : 0
        );
      }
    );
  }
  function renderMoveList(snapshot) {
    R(
      k(MoveList, {
        rows: moveListRows(snapshot.moves, snapshot.cursor, gameAnalysisResult),
        lang
      }),
      moveListEl
    );
  }
  function renderEval(snapshot) {
    var _a;
    const candidate = gameAnalysisResult && !boardSession.previewFen && snapshot.cursor > 0 ? gameAnalysisResult.moves[snapshot.cursor - 1] : void 0;
    const reviewed = (candidate == null ? void 0 : candidate.afterFen) === snapshot.fen ? candidate : void 0;
    let view;
    if (reviewed) {
      view = reviewedEvalView(reviewed.afterWhite);
    } else if (!analysis || !analysis.ok || analysis.lines.length === 0) {
      view = EMPTY_EVAL;
    } else {
      const sideToMove2 = new Chess((_a = analysis.fen) != null ? _a : snapshot.fen).turn();
      view = engineEvalView(analysis.lines[0].score, sideToMove2);
    }
    R(k(EvalBar, view), evalWrap);
  }
  function renderAnalysis(snapshot) {
    var _a;
    renderEval(snapshot);
    if (analyzing) {
      analysisBody.innerHTML = '<div class="analyzing"><span class="spinner"></span> '.concat(T2(lang, "\u062F\u0631 \u062D\u0627\u0644 \u062A\u062D\u0644\u06CC\u0644 \u0628\u0627 Stockfish\u2026", "Analyzing with Stockfish\u2026"), "</div>");
      return;
    }
    if (!analysis) {
      analysisBody.innerHTML = '<div class="empty">'.concat(T2(lang, "\u0628\u0631\u0627\u06CC \u0634\u0631\u0648\u0639 \u062A\u062D\u0644\u06CC\u0644\u060C \u06CC\u06A9 \u062D\u0631\u06A9\u062A \u062B\u0628\u062A \u06A9\u0646\u06CC\u062F.", "Make a move to start analysis."), "</div>");
      return;
    }
    if (!analysis.ok) {
      analysisBody.innerHTML = '<div class="engine-error"><strong>'.concat(T2(lang, "\u062E\u0637\u0627\u06CC \u0645\u0648\u062A\u0648\u0631", "Engine error"), "</strong><p>").concat(escapeHtml(localizeMessage(analysis.error)), "</p></div>");
      return;
    }
    if (analysis.lines.length === 0) {
      analysisBody.innerHTML = '<div class="empty">'.concat(T2(lang, "\u067E\u0627\u0633\u062E\u06CC \u0627\u0632 \u0645\u0648\u062A\u0648\u0631 \u062F\u0631\u06CC\u0627\u0641\u062A \u0646\u0634\u062F.", "No response from the engine."), "</div>");
      return;
    }
    const baseFen = (_a = analysis.fen) != null ? _a : game.getFen();
    const sideToMove2 = new Chess(baseFen).turn();
    const best = analysis.lines[0];
    const labels = [
      T2(lang, "\u0628\u0647\u062A\u0631\u06CC\u0646 \u062D\u0631\u06A9\u062A", "Best move"),
      T2(lang, "\u067E\u06CC\u0634\u0646\u0647\u0627\u062F \u062F\u0648\u0645", "Second best"),
      T2(lang, "\u067E\u06CC\u0634\u0646\u0647\u0627\u062F \u0633\u0648\u0645", "Third best")
    ];
    const colors = ["green", "blue", "yellow"];
    const targetTurn = sideToMove2 === targetColor;
    const cards = analysis.lines.slice(0, 3).map((line, index) => {
      var _a2, _b;
      const first = (_b = (_a2 = line.pv[0]) != null ? _a2 : analysis.bestmove) != null ? _b : "\u2014";
      const san = uciToSan(baseFen, line.pv);
      const score = scoreText(line.score, sideToMove2);
      return '<button class="suggestion '.concat(colors[index], '" data-pv="').concat(line.pv.join(" "), '">\n        <span class="rank-dot">').concat(index === 0 ? "\u2713" : "", '</span>\n        <span class="suggestion-main">\n          <span class="pv">').concat(san || first, '</span>\n          <span class="suggestion-meta">').concat(labels[index], " \xB7 ").concat(T2(lang, "\u0639\u0645\u0642", "depth"), " ").concat(line.depth, '</span>\n        </span>\n        <span class="score">').concat(score.white, "</span>\n      </button>");
    }).join("");
    const liveOpening = detectOpening(game.getHistory());
    analysisBody.innerHTML = "\n    ".concat(liveOpening ? '<div class="opening-line">'.concat(T2(lang, "\u0627\u0641\u062A\u062A\u0627\u062D\u06CC\u0647", "Opening"), ": ").concat(escapeHtml(liveOpening.name), " (").concat(liveOpening.eco, ")</div>") : "", "\n    ").concat(targetTurn ? "" : '<div class="focus-note" data-target="'.concat(targetColor, '">').concat(T2(lang, "\u0646\u0648\u0628\u062A \u062D\u0631\u06CC\u0641", "Opponent to move"), "</div>"), '\n    <div class="analysis-summary">\n      <div><span class="label">').concat(T2(lang, "\u0627\u0631\u0632\u06CC\u0627\u0628\u06CC", "Evaluation"), "</span><strong>").concat(scoreText(best.score, sideToMove2).white, '</strong></div>\n      <div><span class="label">').concat(T2(lang, "\u0639\u0645\u0642", "Depth"), "</span><strong>").concat(analysis.depth, '</strong></div>\n      <div><span class="label">').concat(T2(lang, "\u062E\u0637\u0648\u0637", "Lines"), "</span><strong>").concat(analysis.lines.length, '</strong></div>\n      <div><span class="label">').concat(T2(lang, "\u0632\u0645\u0627\u0646", "Time"), "</span><strong>").concat(analysis.elapsedMs, 'ms</strong></div>\n    </div>\n    <div class="suggestions">').concat(cards, "</div>");
  }
  function summaryCell(label, value) {
    return '<div class="summary-cell"><span>'.concat(label, "</span><strong>").concat(value, "</strong></div>");
  }
  function renderGameAnalysisProgress(progress) {
    gameAnalysisStart.disabled = busyGameAnalysis || progress.active || game.getHistory().length === 0;
    gameAnalysisStop.disabled = !progress.active;
    gameAnalysisProgressBox.hidden = !progress.active;
    if (progress.active) {
      const percent = progress.total > 0 ? progress.processed / progress.total * 100 : 0;
      gameAnalysisProgressBar.style.width = "".concat(percent, "%");
      gameAnalysisProgressText.textContent = T2(
        lang,
        "\u0628\u0631\u0631\u0633\u06CC \u062D\u0631\u06A9\u062A ".concat(westernDigits(progress.processed), " \u0627\u0632 ").concat(westernDigits(progress.total)),
        "Checking move ".concat(westernDigits(progress.processed), " of ").concat(westernDigits(progress.total))
      );
    }
  }
  function renderGameAnalysis(snapshot) {
    var _a, _b;
    const progress = gameAnalysisProgress;
    renderGameAnalysisProgress(progress);
    if (progress.done && !progress.saved && ((_a = progress.result) == null ? void 0 : _a.gameId)) {
      showGameAnalysisMessage(
        "\u062A\u062D\u0644\u06CC\u0644 \u06A9\u0627\u0645\u0644 \u0634\u062F\u060C \u0627\u0645\u0627 \u0630\u062E\u06CC\u0631\u0647\u0654 \u0646\u062A\u06CC\u062C\u0647 \u0646\u0627\u0645\u0648\u0641\u0642 \u0628\u0648\u062F\u061B \u0646\u062A\u06CC\u062C\u0647 \u0641\u0642\u0637 \u062F\u0631 \u062D\u0627\u0641\u0638\u0647 \u0627\u0633\u062A.",
        true
      );
    } else if (progress.error) {
      showGameAnalysisMessage(progress.error, true);
    } else if (progress.cancelled && !gameAnalysisResult) {
      showGameAnalysisMessage("\u062A\u062D\u0644\u06CC\u0644 \u0645\u062A\u0648\u0642\u0641 \u0634\u062F \u0648 \u0646\u062A\u06CC\u062C\u0647\u0627\u06CC \u0630\u062E\u06CC\u0631\u0647 \u0646\u0634\u062F.", true);
    } else if (!gameAnalysisResult && !progress.active) {
      clearGameAnalysisMessage();
    }
    const result = gameAnalysisResult;
    if (!result) {
      gameAnalysisSummary.innerHTML = '<div class="saved-empty">'.concat(T2(lang, "\u0647\u0646\u0648\u0632 \u062A\u062D\u0644\u06CC\u0644\u06CC \u0628\u0631\u0627\u06CC \u0627\u06CC\u0646 \u0628\u0627\u0632\u06CC \u0648\u062C\u0648\u062F \u0646\u062F\u0627\u0631\u062F.", "This game has not been analyzed yet."), "</div>");
      if (gameAnalysisOpening) gameAnalysisOpening.textContent = "";
      if (gameAnalysisGraph) gameAnalysisGraph.innerHTML = "";
      gameAnalysisCurrent.innerHTML = "";
      gameAnalysisMoves.innerHTML = "";
      return;
    }
    const s2 = result.summary;
    gameAnalysisSummary.innerHTML = [
      summaryCell(T2(lang, "\u062A\u062D\u0644\u06CC\u0644\u0634\u062F\u0647", "Analyzed"), westernDigits(s2.analyzedMoves)),
      summaryCell(T2(lang, "\u0628\u0647\u062A\u0631\u06CC\u0646/\u0639\u0627\u0644\u06CC", "Best/Excellent"), westernDigits(s2.bestOrExcellent)),
      summaryCell(T2(lang, "\u062E\u0648\u0628", "Good"), westernDigits(s2.good)),
      summaryCell(T2(lang, "\u0646\u0627\u062F\u0642\u06CC\u0642", "Inaccuracies"), westernDigits(s2.inaccuracies)),
      summaryCell(T2(lang, "\u0627\u0634\u062A\u0628\u0627\u0647", "Mistakes"), westernDigits(s2.mistakes)),
      summaryCell(T2(lang, "\u0627\u0634\u062A\u0628\u0627\u0647 \u0628\u0632\u0631\u06AF", "Blunders"), westernDigits(s2.blunders)),
      summaryCell(T2(lang, "\u0641\u0631\u0635\u062A \u0628\u0631\u062F", "Missed wins"), westernDigits(s2.missedWins)),
      summaryCell(T2(lang, "\u062F\u0642\u062A \u0633\u0641\u06CC\u062F", "White accuracy"), "".concat(westernDigits(s2.accuracyWhite.toFixed(1)), "%")),
      summaryCell(T2(lang, "\u062F\u0642\u062A \u0633\u06CC\u0627\u0647", "Black accuracy"), "".concat(westernDigits(s2.accuracyBlack.toFixed(1)), "%"))
    ].join("");
    const opening = detectOpening(result.moves);
    if (gameAnalysisOpening) {
      gameAnalysisOpening.textContent = opening ? "".concat(T2(lang, "\u0627\u0641\u062A\u062A\u0627\u062D\u06CC\u0647", "Opening"), ": ").concat(opening.name, " (").concat(opening.eco, ")") : "";
    }
    if (gameAnalysisGraph) {
      const graph = buildEvalGraph(result.moves);
      if (!graph) {
        gameAnalysisGraph.innerHTML = "";
      } else {
        const step = 100 / result.moves.length;
        const cursor = (_b = graph.points.find((point) => point.ply === snapshot.cursor)) != null ? _b : graph.points[0];
        const finalScore = result.moves[result.moves.length - 1].afterWhite;
        gameAnalysisGraph.innerHTML = '\n        <div class="eval-graph-head">\n          <span>'.concat(T2(lang, "\u0646\u0645\u0648\u062F\u0627\u0631 \u0627\u0631\u0632\u06CC\u0627\u0628\u06CC", "Evaluation graph"), '</span>\n          <strong dir="ltr">').concat(whiteScoreText(finalScore), '</strong>\n        </div>\n        <svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img"\n          aria-label="').concat(T2(lang, "\u0646\u0645\u0648\u062F\u0627\u0631 \u0627\u0631\u0632\u06CC\u0627\u0628\u06CC \u0628\u0627\u0632\u06CC", "Game evaluation graph"), '">\n          <line class="eval-zero" x1="0" y1="50" x2="100" y2="50"/>\n          <path class="eval-area" d="').concat(graph.area, '"/>\n          <polyline class="eval-line" points="').concat(graph.polyline, '"/>\n          <line class="eval-cursor" x1="').concat(cursor.x, '" y1="0" x2="').concat(cursor.x, '" y2="100"/>\n          ').concat(graph.points.slice(1).map(
          (point) => '<circle class="eval-dot" cx="'.concat(point.x, '" cy="').concat(point.y, '" r="0.9"/>')
        ).join(""), "\n          ").concat(graph.points.slice(1).map((point) => {
          const x2 = Math.max(0, point.x - step / 2);
          return '<rect class="eval-hit" data-graph-ply="'.concat(point.ply, '" x="').concat(x2, '" y="0" width="').concat(step, '" height="100"/>');
        }).join(""), "\n        </svg>");
      }
    }
    const analyzed = snapshot.cursor > 0 ? result.moves[snapshot.cursor - 1] : void 0;
    if (!analyzed) {
      gameAnalysisCurrent.innerHTML = '<div class="analysis-detail">'.concat(T2(lang, "\u0628\u0631\u0627\u06CC \u062F\u06CC\u062F\u0646 \u062C\u0632\u0626\u06CC\u0627\u062A \u0647\u0631 \u062D\u0631\u06A9\u062A\u060C \u0627\u0632 \u062A\u0627\u0631\u06CC\u062E\u0686\u0647 \u06CC\u0627 \u062F\u06A9\u0645\u0647\u0647\u0627\u06CC \u0628\u0627\u0632\u0628\u06CC\u0646\u06CC \u0627\u0633\u062A\u0641\u0627\u062F\u0647 \u06A9\u0646\u06CC\u062F.", "Use the move list or the review buttons to inspect a move."), "</div>");
    } else {
      gameAnalysisCurrent.innerHTML = renderAnalyzedMove(analyzed);
    }
    gameAnalysisMoves.innerHTML = result.moves.map((item) => {
      const current = item.ply === snapshot.cursor ? "current" : "";
      const focused = item.color === targetColor ? "focus-target" : "";
      const mistake = isTargetMistake(item, targetColor) ? "focus-mistake" : "";
      return '<button type="button" class="analysis-move '.concat(qualityClass(item.quality), " ").concat(current, " ").concat(focused, " ").concat(mistake, '"\n        data-analysis-ply="').concat(item.ply, '" title="').concat(qualityLabel(item.quality, lang), '">').concat(westernDigits(item.ply), "</button>");
    }).join("");
  }
  function savedFocus(move) {
    const sideToMove2 = new Chess(move.afterFen).turn();
    const raw = {
      kind: move.afterWhite.kind,
      value: move.afterWhite.value * (sideToMove2 === "w" ? 1 : -1)
    };
    return {
      value: focusValue(raw, sideToMove2, targetColor),
      verdict: focusVerdict(raw, sideToMove2, targetColor),
      text: focusScoreFor(raw, sideToMove2, targetColor)
    };
  }
  function renderAnalyzedMove(move) {
    const pv = move.bestPv.length > 0 ? move.bestPv : move.bestMove ? [move.bestMove] : [];
    const pvSan = pv.length > 0 ? uciToSan(move.beforeFen, pv) : "\u2014";
    const bestText = move.bestMove ? uciToSan(move.beforeFen, [move.bestMove]) : "\u2014";
    const uncertain = move.uncertain ? T2(lang, " \xB7 \u0645\u0648\u0642\u062A", " \xB7 provisional") : "";
    const isTarget = move.color === targetColor;
    const mistake = isTargetMistake(move, targetColor);
    const focus = savedFocus(move);
    return '<div class="analysis-detail'.concat(isTarget ? " focus-target" : "", '">\n    <div class="detail-head">\n      <strong dir="ltr">').concat(westernDigits(move.moveNumber)).concat(move.color === "w" ? "." : "...", " ").concat(escapeHtml(move.san), '</strong>\n      <span class="').concat(qualityClass(move.quality), '">').concat(qualityLabel(move.quality, lang)).concat(uncertain, "</span>\n      ").concat(isTarget ? '<span class="focus-badge">'.concat(T2(lang, "\u0631\u0646\u06AF \u0647\u062F\u0641", "Target color"), "</span>") : "", "\n    </div>\n    <div>").concat(T2(lang, "\u0627\u0631\u0632\u06CC\u0627\u0628\u06CC \u0642\u0628\u0644", "Evaluation before"), ': <strong dir="ltr">').concat(whiteScoreText(move.beforeWhite), "</strong> \xB7 ").concat(T2(lang, "\u0628\u0639\u062F", "after"), ': <strong dir="ltr">').concat(whiteScoreText(move.afterWhite), "</strong></div>\n    <div>").concat(T2(lang, "\u0627\u0641\u062A \u0628\u0631\u062A\u0631\u06CC \u0628\u0627\u0632\u06CC\u06A9\u0646", "Player edge loss"), ': <strong dir="ltr">').concat(westernDigits(move.cpLoss), "</strong> ").concat(T2(lang, "\u0633\u0627\u0646\u062A\u06CC\u067E\u0627\u0648\u0646", "centipawns"), " \xB7 ").concat(T2(lang, "\u0639\u0645\u0642", "Depth"), " ").concat(westernDigits(move.depth), '</div>\n    <div class="focus-line-detail">').concat(T2(lang, "\u062F\u06CC\u062F", "View"), " ").concat(colorText(targetColor), ': <strong dir="ltr">').concat(escapeHtml(focus.text), "</strong> \xB7 ").concat(escapeHtml(focusAdviceText(focus.verdict)), "</div>\n    ").concat(mistake ? '<div class="focus-alternative">'.concat(T2(lang, "\u062D\u0631\u06A9\u062A \u062C\u0627\u06CC\u06AF\u0632\u06CC\u0646 Stockfish", "Stockfish alternative"), ': <strong dir="ltr">').concat(escapeHtml(bestText), "</strong> \xB7 ").concat(T2(lang, "\u0627\u062F\u0627\u0645\u0647", "Continuation"), ": ").concat(escapeHtml(pvSan), "</div>") : "", "\n    <div>").concat(T2(lang, "\u0628\u0647\u062A\u0631\u06CC\u0646 \u0645\u0648\u062A\u0648\u0631", "Best engine move"), ': <strong dir="ltr">').concat(escapeHtml(bestText), '</strong></div>\n    <div class="pv-line">').concat(T2(lang, "\u0627\u062F\u0627\u0645\u0647", "Continuation"), ": ").concat(escapeHtml(pvSan), "</div>\n    ").concat(lang === "fa" ? "<p>".concat(escapeHtml(move.explanation), "</p>") : "", "\n    ").concat(pv.length > 0 ? '<button type="button" data-analysis-pv="'.concat(pv.join(" "), '" data-analysis-fen="').concat(move.beforeFen, '">').concat(T2(lang, "\u0645\u0634\u0627\u0647\u062F\u0647 \u0627\u062F\u0627\u0645\u0647 \u067E\u06CC\u0634\u0646\u0647\u0627\u062F\u06CC", "View suggested line"), "</button>") : "", "\n  </div>");
  }
  function renderToolbar(snapshot) {
    const view = toolbarView({
      cursor: snapshot.cursor,
      moveCount: snapshot.moves.length,
      inPreview: Boolean(boardSession.previewFen),
      // Play mode uses a read-only review clone, so history is browsable.
      locked: false,
      reviewing: Boolean(activeGameId),
      clockWinner: Boolean(clockWinner),
      gameOver: snapshot.isGameOver,
      clockRunning: clock.running,
      paused: clockPausedByUser,
      showArrows,
      analysisActive: activeSideTab === "analysis",
      historyActive: activeSideTab === "history",
      lang
    });
    R(
      k(Toolbar, {
        view,
        lang,
        actions: {
          newGame: openNewGameDialog,
          first: () => reviewNavigate("first"),
          prev: () => reviewNavigate("prev"),
          next: () => reviewNavigate("next"),
          last: () => reviewNavigate("last"),
          toggleClock: () => {
            if (activeGameId || boardSession.previewFen || clockWinner) return;
            const live = game.snapshot();
            if (live.isGameOver || live.cursor !== live.moves.length) return;
            clockPausedByUser = !clockPausedByUser;
            clock = clockPausedByUser ? pauseClock(clock, Date.now()) : resumeClock(clock, Date.now());
            applyClockWinner();
            renderAll();
          },
          toggleArrows: () => {
            showArrows = !showArrows;
            if (!showArrows) clearUserArrows();
            renderAll();
          },
          openAnalysis: () => selectSideTab("analysis", true),
          openHistory: () => selectSideTab("history", true)
        }
      }),
      toolbarEl
    );
  }
  function playHistoryMoveSound(fromPly, toPly, source = game) {
    if (fromPly === toPly) return;
    const index = (toPly > fromPly ? toPly : fromPly) - 1;
    const move = source.getHistory()[index];
    if (move) playMoveSound(move.isCapture);
  }
  var historySlideTimer = null;
  function animateHistoryMove(fromPly, toPly, source = game) {
    var _a;
    if (fromPly === toPly) return;
    try {
      if ((_a = window.matchMedia) == null ? void 0 : _a.call(window, "(prefers-reduced-motion: reduce)").matches) return;
    } catch (e2) {
    }
    if (typeof boardEl.querySelector !== "function") return;
    const backward = toPly < fromPly;
    const move = source.getHistory()[(backward ? fromPly : toPly) - 1];
    if (!move) return;
    const rect = (square) => {
      var _a2;
      return (_a2 = boardEl.querySelector('[data-square="'.concat(square, '"]'))) == null ? void 0 : _a2.getBoundingClientRect();
    };
    const fromRect = rect(move.from);
    const toRect = rect(move.to);
    const pieceSquare = backward ? move.from : move.to;
    const piece = boardEl.querySelector(
      '[data-square="'.concat(pieceSquare, '"] img')
    );
    if (!piece || !fromRect || !toRect) return;
    const dx = backward ? toRect.left - fromRect.left : fromRect.left - toRect.left;
    const dy = backward ? toRect.top - fromRect.top : fromRect.top - toRect.top;
    if (dx === 0 && dy === 0) return;
    if (historySlideTimer !== null) clearTimeout(historySlideTimer);
    piece.classList.remove("piece-slide");
    piece.style.setProperty("--slide-x", "".concat(dx, "px"));
    piece.style.setProperty("--slide-y", "".concat(dy, "px"));
    void piece.offsetWidth;
    piece.classList.add("piece-slide");
    historySlideTimer = setTimeout(() => {
      historySlideTimer = null;
      piece.classList.remove("piece-slide");
      piece.style.removeProperty("--slide-x");
      piece.style.removeProperty("--slide-y");
    }, 210);
  }
  function reviewNavigate(action) {
    if (isPlayView()) {
      const review = playReviewGame != null ? playReviewGame : enterPlayReview();
      if (!review) return;
      exitPreview();
      clearSelection();
      const before2 = review.snapshot().cursor;
      if (action === "first") review.goToPly(0);
      else if (action === "prev") review.undo();
      else if (action === "next") review.redo();
      else review.goToPly(review.getHistory().length);
      const after2 = review.snapshot().cursor;
      playHistoryMoveSound(before2, after2, review);
      renderPlayAll();
      animateHistoryMove(before2, after2, review);
      return;
    }
    exitPreview();
    clearSelection();
    const before = game.snapshot().cursor;
    if (action === "first") game.goToPly(0);
    else if (action === "prev") game.undo();
    else if (action === "next") game.redo();
    else game.goToPly(game.getHistory().length);
    const after = game.snapshot().cursor;
    playHistoryMoveSound(before, after);
    renderAll();
    void requestAnalysis();
    animateHistoryMove(before, after);
  }
  function renderSavedList() {
    savedCount.textContent = T2(
      lang,
      "".concat(westernDigits(savedGames.length), " \u0628\u0627\u0632\u06CC"),
      "".concat(westernDigits(savedGames.length), " games")
    );
    if (savedStats) {
      let wins = 0;
      let draws = 0;
      let losses = 0;
      for (const game2 of savedGames) {
        if (!["1-0", "0-1", "1/2-1/2"].includes(game2.result)) continue;
        if (game2.result === "1/2-1/2") {
          draws += 1;
        } else {
          const color = game2.playerColor === "b" ? "b" : "w";
          if (game2.result === "1-0" && color === "w" || game2.result === "0-1" && color === "b") {
            wins += 1;
          } else {
            losses += 1;
          }
        }
      }
      savedStats.innerHTML = [
        [T2(lang, "\u0628\u0627\u0632\u06CC", "Games"), savedGames.length],
        [T2(lang, "\u0628\u0631\u062F", "Wins"), wins],
        [T2(lang, "\u062A\u0633\u0627\u0648\u06CC", "Draws"), draws],
        [T2(lang, "\u0628\u0627\u062E\u062A", "Losses"), losses]
      ].map(
        ([label, value]) => '<div class="saved-stat"><span>'.concat(label, "</span><strong>").concat(westernDigits(value), "</strong></div>")
      ).join("");
    }
    if (savedGames.length === 0) {
      savedList.innerHTML = '<div class="saved-empty">'.concat(T2(lang, "\u0647\u0646\u0648\u0632 \u0628\u0627\u0632\u06CC\u200C\u0627\u06CC \u0630\u062E\u06CC\u0631\u0647 \u0646\u0634\u062F\u0647 \u0627\u0633\u062A.", "No games saved yet."), "</div>");
      return;
    }
    savedList.innerHTML = savedGames.map((item) => {
      const active = item.id === activeGameId;
      return '<article class="saved-item '.concat(active ? "active" : "", '">\n        <div class="saved-title strong">').concat(escapeHtml(westernDigits(displayGameName(item.name, item.createdAt))), '</div>\n        <div class="saved-subtitle">').concat(escapeHtml(westernDigits(item.white)), ' <span dir="ltr">\u2013</span> ').concat(escapeHtml(westernDigits(item.black)), '</div>\n        <div class="saved-result" dir="ltr">').concat(escapeHtml(item.result), '</div>\n        <div class="saved-meta">').concat(escapeHtml(formatSavedDate(item.createdAt)), " \xB7 ").concat(westernDigits(item.moveCount), " ").concat(T2(lang, "\u062D\u0631\u06A9\u062A", "moves"), '</div>\n        <div class="saved-buttons">\n          <button type="button" data-action="open" data-id="').concat(item.id, '">').concat(T2(lang, "\u0628\u0627\u0632\u0628\u06CC\u0646\u06CC", "Review"), '</button>\n          <button type="button" data-action="resume" data-id="').concat(item.id, '"').concat(["1-0", "0-1", "1/2-1/2"].includes(item.result) ? ' disabled title="'.concat(T2(lang, "\u0628\u0627\u0632\u06CC \u062A\u0645\u0627\u0645\u0634\u062F\u0647 \u0642\u0627\u0628\u0644 \u0627\u062F\u0627\u0645\u0647 \u0646\u06CC\u0633\u062A", "A finished game cannot be resumed"), '"') : "", ">").concat(T2(lang, "\u0627\u062F\u0627\u0645\u0647 \u0628\u0627\u0632\u06CC", "Resume"), '</button>\n          <button type="button" data-action="rename" data-id="').concat(item.id, '">').concat(T2(lang, "\u062A\u063A\u06CC\u06CC\u0631 \u0646\u0627\u0645", "Rename"), '</button>\n          <button type="button" data-action="export" data-id="').concat(item.id, '">PGN</button>\n          <button type="button" class="danger" data-action="delete" data-id="').concat(item.id, '">').concat(T2(lang, "\u062D\u0630\u0641", "Delete"), "</button>\n        </div>\n      </article>");
    }).join("");
  }
  function renderBoardSkinPreview() {
    const backRank = ["r", "n", "b", "q", "k", "b", "n", "r"];
    const rows = [
      { rank: 8, color: "b" },
      { rank: 1, color: "w" }
    ];
    boardSkinPreview.innerHTML = rows.map(
      ({ rank: rank2, color }) => '<div class="preview-row">'.concat(backRank.map((type, file2) => {
        var _a;
        const light = isLightSquare(file2, rank2);
        return '<span class="preview-square '.concat(light ? "light" : "dark", '"><img src="').concat(pieceSrc(color, type), '" alt="').concat((_a = PIECE_LABELS["".concat(color).concat(type)]) != null ? _a : "\u0645\u0647\u0631\u0647", '"></span>');
      }).join(""), "</div>")
    ).join("");
  }
  function applyBoardSkin() {
    document.body.dataset.skin = boardSkin;
    settingBoardSkin.value = boardSkin;
    renderBoardSkinPreview();
  }
  function renderTargetFocus() {
    settingTargetColor.value = targetColor;
    targetFocusBadge.textContent = "".concat(T2(lang, "\u0631\u0646\u06AF \u0647\u062F\u0641", "Target color"), ": ").concat(colorText(targetColor));
    targetFocusBadge.title = T2(
      lang,
      "\u062A\u062D\u0644\u06CC\u0644 \u0648 \u0627\u0634\u062A\u0628\u0627\u0647\u0627\u062A \u0627\u0632 \u062F\u06CC\u062F \u0627\u06CC\u0646 \u0631\u0646\u06AF",
      "Analysis and mistakes from this color's view"
    );
    targetFocusBadge.dataset.target = targetColor;
  }
  function renderAll() {
    if (isPlayView()) {
      renderPlayAll();
      return;
    }
    boardColumn.classList.remove("play-view");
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
    previewBar.hidden = !boardSession.previewFen;
    if (boardSession.previewFen) previewText.textContent = boardSession.previewTitle;
    reviewBar.hidden = !activeGameId;
    if (activeGameId) reviewInfo.textContent = reviewText(snapshot);
    btnReviewNew.textContent = T2(lang, "\u0628\u0627\u0632\u06AF\u0634\u062A \u0628\u0647 \u0628\u0627\u0632\u06CC", "Back to game");
    if (playActions) playActions.hidden = true;
    settingPlayEnabled.checked = playEnabled;
    scheduleSessionSave();
  }
  async function checkEngineStatus() {
    try {
      const response = await api.status();
      const status = await response.json();
      if (status.connected && status.engine) {
        engineBadge.textContent = T2(
          lang,
          "Stockfish \u0645\u062A\u0635\u0644 \u2014 ".concat(status.engine.path.split("/").pop()),
          "Stockfish connected \u2014 ".concat(status.engine.path.split("/").pop())
        );
        engineBadge.className = "engine-badge ok";
      } else {
        engineBadge.textContent = status.error && localizeMessage(status.error) || T2(lang, "Stockfish \u062F\u0631 \u062F\u0633\u062A\u0631\u0633 \u0646\u06CC\u0633\u062A", "Stockfish unavailable");
        engineBadge.className = "engine-badge error";
      }
    } catch (error) {
      engineBadge.textContent = "".concat(T2(lang, "\u062E\u0637\u0627\u06CC \u0633\u0631\u0648\u0631 \u0645\u062D\u0644\u06CC", "Local server error"), ": ").concat(localizeMessage(
        error instanceof Error ? error.message : String(error)
      ));
      engineBadge.className = "engine-badge error";
    }
  }
  async function requestAnalysis(positionOverride) {
    const seq = ++requestSeq;
    analysisController == null ? void 0 : analysisController.abort();
    analysisController = typeof AbortController === "function" ? new AbortController() : null;
    analyzing = true;
    analysis = null;
    renderAnalysis(game.snapshot());
    renderBoard(game.snapshot());
    const position = positionOverride != null ? positionOverride : game.getEnginePosition();
    try {
      const response = await api.analyze(
        {
          positionCommand: position.uciPositionCommand,
          fen: position.fen,
          movetime: 1200
        },
        analysisController == null ? void 0 : analysisController.signal
      );
      const data = await response.json();
      if (seq !== requestSeq) return;
      analysis = data;
    } catch (error) {
      if (seq !== requestSeq) return;
      if (error.name === "AbortError") return;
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
      void pollGameAnalysis();
    }, 700);
  }
  async function pollGameAnalysis() {
    if (gameAnalysisPolling || !gameAnalysisProgress.active) return;
    gameAnalysisPolling = true;
    try {
      const response = await api.gameAnalysisStatus();
      if (!response.ok) throw new Error(await apiErrorMessage(response));
      const data = await response.json();
      gameAnalysisProgress = data.progress;
      let terminal = false;
      if (data.progress.done) {
        gameAnalysisResult = data.progress.result;
        stopGameAnalysisPolling();
        void setWakeLock(false);
        terminal = true;
      } else if (!data.progress.active && data.progress.error) {
        gameAnalysisResult = null;
        stopGameAnalysisPolling();
        void setWakeLock(false);
        terminal = true;
      }
      if (terminal) renderGameAnalysis(game.snapshot());
      else renderGameAnalysisProgress(data.progress);
    } catch (error) {
      stopGameAnalysisPolling();
      void setWakeLock(false);
      gameAnalysisProgress = {
        ...gameAnalysisProgress,
        active: false,
        done: false,
        saved: false,
        error: "\u062E\u0637\u0627 \u062F\u0631 \u062F\u0631\u06CC\u0627\u0641\u062A \u067E\u06CC\u0634\u0631\u0641\u062A \u062A\u062D\u0644\u06CC\u0644: ".concat(error instanceof Error ? error.message : error)
      };
      renderGameAnalysis(game.snapshot());
    } finally {
      gameAnalysisPolling = false;
    }
  }
  async function startGameAnalysis() {
    var _a;
    if (busyGameAnalysis || gameAnalysisProgress.active) return;
    const total = game.getHistory().length;
    if (total === 0) {
      showGameAnalysisMessage("\u0647\u06CC\u0686 \u062D\u0631\u06A9\u062A\u06CC \u0628\u0631\u0627\u06CC \u062A\u062D\u0644\u06CC\u0644 \u0648\u062C\u0648\u062F \u0646\u062F\u0627\u0631\u062F.", true);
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
        throw new Error((_a = data.error) != null ? _a : "\u0634\u0631\u0648\u0639 \u062A\u062D\u0644\u06CC\u0644 \u0628\u0627\u0632\u06CC \u0646\u0627\u0645\u0648\u0641\u0642 \u0628\u0648\u062F.");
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
      void setWakeLock(true);
      renderAll();
    } catch (error) {
      showGameAnalysisMessage(
        error instanceof Error ? error.message : String(error),
        true
      );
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
    void setWakeLock(false);
    try {
      await api.stopGameAnalysis();
    } catch (e2) {
    }
  }
  async function loadCachedGameAnalysis(gameId) {
    var _a, _b;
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
        } catch (e2) {
        }
        renderAll();
        attempt = await requestResult(gameAnalysisMode);
      }
      const response = attempt.response;
      const data = attempt.data;
      if (response.status === 404) return;
      if (seq !== cachedAnalysisSeq || activeGameId !== gameId) return;
      if (!response.ok || !data.ok || !data.result) {
        if (response.status === 409) {
          showGameAnalysisMessage(
            data.code === "analysis_mismatch" ? "".concat((_a = data.error) != null ? _a : "\u062A\u062D\u0644\u06CC\u0644 \u0630\u062E\u06CC\u0631\u0647\u0634\u062F\u0647 \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A.", " \u0641\u0627\u06CC\u0644 \u062A\u062D\u0644\u06CC\u0644 \u062D\u0641\u0638 \u0634\u062F.") : (_b = data.error) != null ? _b : "\u062A\u062D\u0644\u06CC\u0644 \u0630\u062E\u06CC\u0631\u0647\u0634\u062F\u0647 \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A.",
            true
          );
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
    } catch (e2) {
    }
  }
  async function loadSavedGames() {
    var _a;
    try {
      const response = await api.listGames();
      if (!response.ok) throw new Error(await apiErrorMessage(response));
      const data = await response.json();
      savedGames = (_a = data.games) != null ? _a : [];
      renderAll();
    } catch (error) {
      showSavedMessage(
        "\u062E\u0637\u0627 \u062F\u0631 \u0628\u0627\u0631\u06AF\u0630\u0627\u0631\u06CC \u0628\u0627\u0632\u06CC\u0647\u0627\u06CC \u0630\u062E\u06CC\u0631\u0647\u0634\u062F\u0647: ".concat(error instanceof Error ? error.message : error),
        true
      );
    }
  }
  function applyPlayerColor(color, persist) {
    playerColor = normalizePlayerColor(color);
    if (activeGameId) savedBoardOrientation = playerColor;
    if (persist) {
      preferredPlayerColor = playerColor;
      try {
        localStorage.setItem(PLAYER_COLOR_KEY, playerColor);
      } catch (e2) {
      }
    }
    clearSelection();
    renderAll();
  }
  function openNewGameDialog() {
    fillNewGameLevelSelect(newGameWhiteLevel);
    fillNewGameLevelSelect(newGameBlackLevel);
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
    applyNewGameStrengths(color);
    closeNewGameDialog();
    if (playEnabled) {
      activatePlayGame(new ChessGame(), null, color);
    } else {
      applyPlayerColor(color, true);
      startNewGame(config);
    }
  }
  function leaveReview() {
    if (!activeGameId && !reviewReturn) return;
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
    applySideTab("analysis");
    renderAll();
    void requestAnalysis();
  }
  function startNewGame(config = preferredClockConfig) {
    game.newGame();
    clearUserArrows();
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
    applySideTab("analysis");
    renderAll();
    void requestAnalysis();
  }
  async function openSavedGame(id) {
    var _a;
    if (playEnabled || playGame) await exitPlayMode();
    playEnabled = false;
    playGame = null;
    playGameId = null;
    settingPlayEnabled.checked = false;
    try {
      const response = await api.getGame(id);
      if (!response.ok) throw new Error(await apiErrorMessage(response));
      const data = await response.json();
      const record2 = data.game;
      currentSavedName = displayGameName(record2.name, record2.createdAt);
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
      applySession(enterReview(currentSession(), record2.id));
      game.importPgn(record2.pgn);
      savedBoardOrientation = boardOrientationFromRecord(record2);
      playerColor = savedBoardOrientation;
      clock = clockFromSaved((_a = normalizeSavedClock(record2.clock)) != null ? _a : defaultSavedClock(preferredClockConfig));
      clockPausedByUser = true;
      clockWinner = clock.winner;
      if (clockWinner) saveResult.value = clockWinner === "w" ? "1-0" : "0-1";
      resetGameAnalysis();
      saveWhite.value = record2.white;
      saveBlack.value = record2.black;
      saveResult.value = ["*", "1-0", "0-1", "1/2-1/2"].includes(record2.result) ? record2.result : "*";
      clearSelection();
      exitPreview();
      applySideTab("history");
      renderAll();
      void requestAnalysis();
      void loadCachedGameAnalysis(record2.id);
      showSavedMessage("\u0628\u0627\u0632\u06CC \u0630\u062E\u06CC\u0631\u0647\u0634\u062F\u0647 \u0628\u0627\u0632 \u0634\u062F. \u0645\u06CC\u062A\u0648\u0627\u0646\u06CC\u062F \u062D\u0631\u06A9\u0627\u062A \u0631\u0627 \u0628\u0627\u0632\u0628\u06CC\u0646\u06CC \u06A9\u0646\u06CC\u062F.");
    } catch (error) {
      showSavedMessage(
        "\u062E\u0637\u0627 \u062F\u0631 \u0628\u0627\u0632\u06A9\u0631\u062F\u0646 \u0628\u0627\u0632\u06CC: ".concat(error instanceof Error ? error.message : error),
        true
      );
    }
  }
  async function resumeSavedGame(id) {
    if (playEnabled) await exitPlayMode();
    if (activeGameId) leaveReview();
    try {
      const response = await api.getGame(id);
      if (!response.ok) throw new Error(await apiErrorMessage(response));
      const data = await response.json();
      const record2 = data.game;
      currentSavedName = displayGameName(record2.name, record2.createdAt);
      const resumed = new ChessGame();
      resumed.importPgn(record2.pgn);
      const state = resumed.snapshot();
      const finished = state.isGameOver || ["1-0", "0-1", "1/2-1/2"].includes(record2.result);
      if (finished) {
        showSavedMessage("\u0627\u06CC\u0646 \u0628\u0627\u0632\u06CC \u062A\u0645\u0627\u0645 \u0634\u062F\u0647 \u0627\u0633\u062A\u061B \u0642\u0627\u0628\u0644 \u0627\u062F\u0627\u0645\u0647 \u0646\u06CC\u0633\u062A. \u0622\u0646\u0631\u0627 \u0628\u0627\u0632\u0628\u06CC\u0646\u06CC \u06A9\u0646\u06CC\u062F.", true);
        return;
      }
      if (record2.playMode === "pvp" || record2.playMode === "ai") {
        playMode = record2.playMode;
      }
      if (record2.playHumanColor === "w" || record2.playHumanColor === "b") {
        playHumanColor = record2.playHumanColor;
      }
      if (isPlayLevel(record2.playPlayerLevel)) {
        playPlayerLevel = record2.playPlayerLevel;
      }
      if (isPlayLevel(record2.playOpponentLevel)) {
        playOpponentLevel = record2.playOpponentLevel;
      }
      persistPlayLevel(PLAY_PLAYER_LEVEL_KEY, playPlayerLevel);
      persistPlayLevel(PLAY_OPPONENT_LEVEL_KEY, playOpponentLevel);
      saveWhite.value = record2.white;
      saveBlack.value = record2.black;
      saveResult.value = ["*", "1-0", "0-1", "1/2-1/2"].includes(record2.result) ? record2.result : "*";
      applySession(resumeGame(currentSession(), record2.id));
      resetGameAnalysis();
      playResumeClock = normalizeSavedClock(record2.clock);
      playResumeMoveCount = resumed.getHistory().length;
      savedBoardOrientation = null;
      activatePlayGame(
        resumed,
        record2.id,
        boardOrientationFromRecord(record2),
        resumeSavedClockForPlay(
          record2.clock,
          state.turn,
          preferredClockConfig,
          Date.now()
        )
      );
      showSavedMessage("\u0628\u0627\u0632\u06CC \u0630\u062E\u06CC\u0631\u0647\u0634\u062F\u0647 \u0627\u0632 \u0622\u062E\u0631\u06CC\u0646 position \u0627\u062F\u0627\u0645\u0647 \u0645\u06CC\u06CC\u0627\u0628\u062F.");
    } catch (error) {
      showSavedMessage(
        "\u062E\u0637\u0627 \u062F\u0631 \u0627\u062F\u0627\u0645\u0647\u0654 \u0628\u0627\u0632\u06CC: ".concat(error instanceof Error ? error.message : error),
        true
      );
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
    applySideTab("analysis");
    renderAll();
    void requestAnalysis();
  }
  async function saveCurrentGame() {
    var _a;
    if (busySave) return;
    const savingPlayGame = playEnabled && playGame !== null;
    const source = savingPlayGame ? playGame : game;
    if (source.getHistory().length === 0) {
      showSavedMessage("\u0647\u06CC\u0686 \u062D\u0631\u06A9\u062A\u06CC \u0628\u0631\u0627\u06CC \u0630\u062E\u06CC\u0631\u0647 \u0648\u062C\u0648\u062F \u0646\u062F\u0627\u0631\u062F.", true);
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
          white: saveWhite.value.trim() || "\u0633\u0641\u06CC\u062F",
          black: saveBlack.value.trim() || "\u0633\u06CC\u0627\u0647",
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
        showSavedMessage((_a = data.error) != null ? _a : "\u0630\u062E\u06CC\u0631\u0647 \u0628\u0627\u0632\u06CC \u0646\u0627\u0645\u0648\u0641\u0642 \u0628\u0648\u062F.", true);
        return;
      }
      const hadCurrentAnalysis = gameAnalysisResult !== null;
      currentSavedName = displayGameName(data.game.name, data.game.createdAt);
      const session = currentSession();
      applySession(
        savingPlayGame ? resumeGame(session, data.game.id) : enterReview(session, data.game.id)
      );
      if (savingPlayGame && !data.unchanged) {
        playResumeClock = savedClockValue;
        playResumeMoveCount = source.getHistory().length;
      }
      await loadSavedGames();
      if (data.unchanged) {
        showSavedMessage("\u062A\u063A\u06CC\u06CC\u0631 \u062C\u062F\u06CC\u062F\u06CC \u0628\u0631\u0627\u06CC \u0630\u062E\u06CC\u0631\u0647 \u0648\u062C\u0648\u062F \u0646\u062F\u0627\u0631\u062F\u061B \u0631\u06A9\u0648\u0631\u062F \u0642\u0628\u0644\u06CC \u062F\u0633\u062A\u0646\u062E\u0648\u0631\u062F\u0647 \u0645\u0627\u0646\u062F.");
      } else if (savingPlayGame) {
        showSavedMessage(
          updatingId ? "\u0627\u062F\u0627\u0645\u0647\u0654 \u0628\u0627\u0632\u06CC \u0630\u062E\u06CC\u0631\u0647 \u0648 \u0622\u062E\u0631\u06CC\u0646 \u0648\u0636\u0639\u06CC\u062A \u0628\u0647\u0631\u0648\u0632\u0631\u0633\u0627\u0646\u06CC \u0634\u062F." : "\u0628\u0627\u0632\u06CC \u062D\u0627\u0644\u062A \u0628\u0627\u0632\u06CC \u0630\u062E\u06CC\u0631\u0647 \u0634\u062F."
        );
      } else {
        showSavedMessage(
          hadCurrentAnalysis ? "\u0628\u0627\u0632\u06CC \u0630\u062E\u06CC\u0631\u0647 \u0634\u062F. \u062A\u062D\u0644\u06CC\u0644 \u0628\u0627\u0632\u06CC \u0641\u0639\u0644\u06CC \u062F\u0631 \u062D\u0627\u0641\u0638\u0647 \u0628\u0648\u062F\u061B \u0628\u0631\u0627\u06CC \u067E\u06CC\u0648\u0646\u062F \u0622\u0646 \u0628\u0647 \u0628\u0627\u0632\u06CC \u0630\u062E\u06CC\u0631\u0647\u0634\u062F\u0647\u060C \u0628\u0627\u0632\u06CC \u0631\u0627 \u0628\u0627\u0632 \u06A9\u0646\u06CC\u062F \u0648 \u062F\u0648\u0628\u0627\u0631\u0647 \u062A\u062D\u0644\u06CC\u0644 \u0631\u0627 \u0622\u063A\u0627\u0632 \u06A9\u0646\u06CC\u062F." : "\u0628\u0627\u0632\u06CC \u0628\u0627 \u0645\u0648\u0641\u0642\u06CC\u062A \u0630\u062E\u06CC\u0631\u0647 \u0634\u062F."
        );
      }
    } catch (error) {
      showSavedMessage(
        "\u0630\u062E\u06CC\u0631\u0647 \u0628\u0627\u0632\u06CC \u0646\u0627\u0645\u0648\u0641\u0642 \u0628\u0648\u062F: ".concat(error instanceof Error ? error.message : error),
        true
      );
    } finally {
      busySave = false;
      el("btn-save-confirm").disabled = false;
    }
  }
  function requestDelete(id) {
    const item = savedGames.find((gameItem) => gameItem.id === id);
    if (!item) return;
    pendingDeleteId = id;
    confirmText.textContent = T2(
      lang,
      "\u0628\u0627\u0632\u06CC \xAB".concat(item.white, " \u2013 ").concat(item.black, "\xBB \u062D\u0630\u0641 \u0634\u0648\u062F\u061F \u0627\u06CC\u0646 \u0639\u0645\u0644 \u0642\u0627\u0628\u0644 \u0628\u0627\u0632\u06AF\u0634\u062A \u0646\u06CC\u0633\u062A."),
      "Delete the game \u201C".concat(item.white, " \u2013 ").concat(item.black, "\u201D? This cannot be undone.")
    );
    confirmModal.hidden = false;
  }
  async function confirmDelete() {
    if (!pendingDeleteId) return;
    const id = pendingDeleteId;
    pendingDeleteId = null;
    confirmModal.hidden = true;
    try {
      const response = await api.deleteGame(id);
      if (!response.ok) throw new Error(await apiErrorMessage(response));
      if (activeGameId === id) {
        activeGameId = null;
        resetGameAnalysis();
      }
      await loadSavedGames();
      showSavedMessage("\u0628\u0627\u0632\u06CC \u062D\u0630\u0641 \u0634\u062F.");
    } catch (error) {
      showSavedMessage(
        "\u062E\u0637\u0627 \u062F\u0631 \u062D\u0630\u0641 \u0628\u0627\u0632\u06CC: ".concat(error instanceof Error ? error.message : error),
        true
      );
    }
  }
  async function exportGame(id) {
    try {
      const response = await api.exportPgn(id);
      if (!response.ok) throw new Error(await apiErrorMessage(response));
      const blob = new Blob([await response.text()], {
        type: "application/x-chess-pgn;charset=utf-8"
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "game-".concat(id.slice(0, 8), ".pgn");
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1e3);
      showSavedMessage("\u0641\u0627\u06CC\u0644 PGN \u0635\u0627\u062F\u0631 \u0634\u062F.");
    } catch (error) {
      showSavedMessage(
        "\u062E\u0637\u0627 \u062F\u0631 \u0635\u062F\u0648\u0631 PGN: ".concat(error instanceof Error ? error.message : error),
        true
      );
    }
  }
  async function importPgnFile() {
    var _a, _b;
    const file2 = (_a = pgnFile.files) == null ? void 0 : _a[0];
    if (!file2 || busyImport) return;
    if (file2.size > 2e6) {
      showSavedMessage("\u0641\u0627\u06CC\u0644 PGN \u0628\u06CC\u0634 \u0627\u0632 \u062D\u062F \u0628\u0632\u0631\u06AF \u0627\u0633\u062A.", true);
      pgnFile.value = "";
      return;
    }
    busyImport = true;
    try {
      const pgn2 = await file2.text();
      const response = await api.importPgn(pgn2);
      const data = await response.json();
      if (!response.ok || !data.payload) {
        showSavedMessage((_b = data.error) != null ? _b : "\u0648\u0627\u0631\u062F \u06A9\u0631\u062F\u0646 PGN \u0646\u0627\u0645\u0648\u0641\u0642 \u0628\u0648\u062F.", true);
        return;
      }
      openImportedPayload(data.payload);
      showSavedMessage(
        "PGN \u0645\u0639\u062A\u0628\u0631 \u0628\u0648\u062F \u0648 ".concat(westernDigits(data.payload.moveCount), " \u062D\u0631\u06A9\u062A \u0648\u0627\u0631\u062F \u0634\u062F.")
      );
    } catch (error) {
      showSavedMessage(
        "\u0648\u0627\u0631\u062F \u06A9\u0631\u062F\u0646 PGN \u0646\u0627\u0645\u0648\u0641\u0642 \u0628\u0648\u062F: ".concat(error instanceof Error ? error.message : error),
        true
      );
    } finally {
      busyImport = false;
      pgnFile.value = "";
    }
  }
  function setPlayArrows(moves) {
    var _a;
    playArrows = moves;
    playArrowFen = moves.length > 0 ? (_a = playGame == null ? void 0 : playGame.getFen()) != null ? _a : null : null;
  }
  function renderPlayArrows() {
    var _a, _b;
    if (!shouldShowPlayArrows({
      playEnabled,
      showArrows,
      turn: (_a = playGame == null ? void 0 : playGame.snapshot().turn) != null ? _a : "w",
      humanColor: playHumanColor,
      mode: playMode,
      autoApply: playAutoApply,
      hasArrows: playArrows.length > 0,
      hint: playHintMode
    })) {
      return [];
    }
    const fen = (_b = playGame == null ? void 0 : playGame.getFen()) != null ? _b : null;
    if (!fen || playArrowFen !== fen) return [];
    let legal = null;
    try {
      legal = new Set(
        new Chess(fen).moves({ verbose: true }).map((move) => {
          var _a2;
          return "".concat(move.from).concat(move.to).concat((_a2 = move.promotion) != null ? _a2 : "");
        })
      );
    } catch (e2) {
      legal = null;
    }
    const colors = ["#4ade80", "#facc15", "#60a5fa"];
    const moves = playArrows.slice(0, 3);
    const offsets = spreadArrowOffsets(moves, playerColor);
    return moves.map((uci, i2) => {
      var _a2;
      if (!(legal == null ? void 0 : legal.has(uci))) return null;
      return boardArrow(
        uci.slice(0, 2),
        uci.slice(2, 4),
        colors[i2],
        "play-arrow-".concat(i2),
        (_a2 = offsets[i2]) != null ? _a2 : 0
      );
    }).filter((arrow) => arrow !== null);
  }
  function playStatusText() {
    if (!playGame) return "";
    if (premove) {
      return T2(
        lang,
        "\u067E\u06CC\u0634\u200C\u062D\u0631\u06A9\u062A ".concat(premoveSan(), " \u2014 \u062F\u0631 \u0627\u0646\u062A\u0638\u0627\u0631 \u062D\u0631\u06CC\u0641"),
        "Premove ".concat(premoveSan(), " \u2014 waiting for the opponent")
      );
    }
    const turn = playGame.snapshot().turn;
    const level = playLevelForTurn();
    const label = level === "max" ? T2(lang, "\u062D\u062F\u0627\u06A9\u062B\u0631 \u0642\u062F\u0631\u062A Stockfish", "Maximum Stockfish strength") : T2(
      lang,
      "\u0633\u0637\u062D \u0647\u062F\u0641 \u062A\u0642\u0631\u06CC\u0628\u06CC ".concat(westernDigits(level)),
      "Approximate target level ".concat(westernDigits(level))
    );
    if (playBusy) {
      if (playHintMode) {
        return T2(
          lang,
          "\u062F\u0631 \u062D\u0627\u0644 \u0645\u062D\u0627\u0633\u0628\u0647\u0654 \u0631\u0627\u0647\u0646\u0645\u0627 \u2014 ".concat(colorText(turn)),
          "Computing a hint \u2014 ".concat(colorText(turn))
        );
      }
      return T2(
        lang,
        "\u062F\u0631 \u062D\u0627\u0644 \u062C\u0633\u062A\u062C\u0648 \u2014 ".concat(colorText(turn), " \xB7 ").concat(label),
        "Searching \u2014 ".concat(colorText(turn), " \xB7 ").concat(label)
      );
    }
    return "".concat(colorText(turn), " \xB7 ").concat(label).concat(playMessage ? " \u2014 ".concat(localizeMessage(playMessage)) : "");
  }
  function stopPlayForOutcome() {
    playSeq++;
    stopPlayPolling();
    playBusy = false;
    playAutoApply = false;
    playHintMode = false;
    premove = null;
    playArrows = [];
    void api.playStop().catch(() => void 0);
    clockPausedByUser = true;
    clock = pauseClock(clock, Date.now());
  }
  function resignPlay() {
    if (!playGame || playOutcome || clockWinner) return;
    const snapshot = playGame.snapshot();
    if (snapshot.isGameOver) return;
    const loser = playMode === "ai" ? playHumanColor : snapshot.turn;
    const winner = loser === "w" ? "b" : "w";
    playOutcome = "resign";
    playResignedBy = loser;
    saveResult.value = winner === "w" ? "1-0" : "0-1";
    stopPlayForOutcome();
    renderPlayAll();
  }
  function drawPlay() {
    if (!playGame || playOutcome || clockWinner) return;
    if (playGame.snapshot().isGameOver) return;
    playOutcome = "draw";
    playResignedBy = null;
    saveResult.value = "1/2-1/2";
    stopPlayForOutcome();
    renderPlayAll();
  }
  function rematchPlay() {
    if (!playGame) return;
    saveResult.value = "*";
    activatePlayGame(
      new ChessGame(),
      null,
      playMode === "ai" ? playHumanColor : playerColor
    );
  }
  function sanForUci(uci) {
    if (!playGame) return uci;
    try {
      const probe = new Chess(playGame.getFen());
      return probe.move(uciToDescriptor(uci)).san;
    } catch (e2) {
      return uci;
    }
  }
  function requestHint() {
    if (!playCanHint()) return;
    clearUserArrows();
    void startPlaySearch(false, true);
  }
  function takebackPlay() {
    const plies = takebackPlies();
    if (!playGame || plies === 0 || playHasFinished()) return;
    playSeq++;
    stopPlayPolling();
    playBusy = false;
    playAutoApply = false;
    playHintMode = false;
    premove = null;
    playArrows = [];
    playMessage = "";
    void api.playStop().catch(() => void 0);
    const result = playGame.takeBack(plies);
    if (!result.ok) {
      renderPlayAll();
      return;
    }
    clearUserArrows();
    clearSelection();
    exitPreview();
    clock = alignClockSide(clock, result.snapshot.turn, Date.now());
    renderPlayAll();
    void startPlaySearch(false);
  }
  function enterPlayReview() {
    if (!playGame) return null;
    const clone2 = new ChessGame();
    try {
      clone2.importPgn(playGame.exportFullPgn());
    } catch (e2) {
      return null;
    }
    clone2.goToPly(playGame.snapshot().cursor);
    playReviewGame = clone2;
    playSeq++;
    stopPlayPolling();
    playBusy = false;
    playAutoApply = false;
    playHintMode = false;
    premove = null;
    playArrows = [];
    playMessage = "";
    void api.playStop().catch(() => void 0);
    return clone2;
  }
  function exitPlayReview() {
    if (!playReviewGame) return;
    playReviewGame = null;
    clearSelection();
    exitPreview();
    renderPlayAll();
    const live = playGame == null ? void 0 : playGame.snapshot();
    if (live && !live.isGameOver && !clockWinner && !playOutcome) {
      void startPlaySearch(
        playMode === "ai" && live.turn !== playHumanColor
      );
    }
  }
  function renderPlayAll() {
    if (!isPlayView()) return;
    boardColumn.classList.add("play-view");
    const liveSnapshot = playGame.snapshot();
    const displayGame = playReviewGame != null ? playReviewGame : playGame;
    const snapshot = displayGame.snapshot();
    syncClockActivity(liveSnapshot);
    renderPlayers(liveSnapshot);
    renderStatus(liveSnapshot);
    renderBoard(snapshot, playReviewGame ? [] : renderPlayArrows());
    renderMoveList(snapshot);
    renderToolbar(snapshot);
    applyBoardOrientation();
    renderTargetFocus();
    settingPlayEnabled.checked = true;
    updatePlayModeUi();
    settingPlayHumanColor.value = playHumanColor;
    settingPlayPlayerLevel.value = String(playPlayerLevel);
    settingPlayOpponentLevel.value = String(playOpponentLevel);
    const resignedWinner = playResignedBy === "w" ? "b" : playResignedBy === "b" ? "w" : null;
    playStatusEl.textContent = playOutcome === "draw" ? T2(lang, "\u062A\u0633\u0627\u0648\u06CC \u062A\u0648\u0627\u0641\u0642\u06CC", "Draw agreed") : playOutcome === "resign" && playResignedBy && resignedWinner ? T2(
      lang,
      "".concat(colorText(playResignedBy), " \u062A\u0633\u0644\u06CC\u0645 \u0634\u062F \u2014 ").concat(colorText(resignedWinner), " \u0628\u0631\u0646\u062F\u0647"),
      "".concat(colorText(playResignedBy), " resigned \u2014 ").concat(colorText(resignedWinner), " wins")
    ) : playReviewGame ? T2(lang, "\u0645\u0631\u0648\u0631 \u062A\u0627\u0631\u06CC\u062E\u0686\u0647 \u2014 \u0628\u0627\u0632\u06CC \u0632\u0646\u062F\u0647 \u0645\u0648\u0642\u062A\u0627\u064B \u0645\u062A\u0648\u0642\u0641 \u0627\u0633\u062A", "Reviewing history \u2014 live game paused") : playStatusText();
    if (playActions) {
      playActions.hidden = false;
      const finished = Boolean(playOutcome) || Boolean(playReviewGame) || Boolean(clockWinner) || liveSnapshot.isGameOver;
      if (btnPlayDraw) btnPlayDraw.disabled = finished;
      if (btnPlayResign) btnPlayResign.disabled = finished;
      if (btnPlayRematch) btnPlayRematch.disabled = false;
      if (btnPlayHint) btnPlayHint.disabled = finished || !playCanHint();
      if (btnPlayTakeback) {
        btnPlayTakeback.disabled = finished || takebackPlies() === 0;
      }
    }
    btnPlayStop.disabled = !playBusy;
    previewBar.hidden = true;
    reviewBar.hidden = !playReviewGame;
    if (playReviewGame) {
      reviewInfo.textContent = T2(
        lang,
        "\u0645\u0631\u0648\u0631 \u062D\u0631\u06A9\u062A ".concat(westernDigits(snapshot.cursor), " \u0627\u0632 ").concat(westernDigits(snapshot.moves.length)),
        "Reviewing move ".concat(snapshot.cursor, " of ").concat(snapshot.moves.length)
      );
      btnReviewNew.textContent = T2(lang, "\u0628\u0627\u0632\u06AF\u0634\u062A \u0628\u0647 \u0628\u0627\u0632\u06CC \u0632\u0646\u062F\u0647", "Return to live");
    } else {
      btnReviewNew.textContent = T2(lang, "\u0628\u0627\u0632\u06AF\u0634\u062A \u0628\u0647 \u0628\u0627\u0632\u06CC", "Back to game");
    }
    scheduleSessionSave();
  }
  function stopPlayPolling() {
    if (playTimer !== null) {
      window.clearInterval(playTimer);
      playTimer = null;
    }
    playPolling = false;
  }
  async function startPlaySearch(autoApply, hint = false) {
    var _a;
    if (!playEnabled || !playGame || playReviewGame || playOutcome) return;
    const seq = ++playSeq;
    playBusy = true;
    playAutoApply = autoApply && !hint;
    playHintMode = hint;
    playArrows = [];
    playMessage = "";
    renderPlayAll();
    try {
      const snapshot = playGame.snapshot();
      const view = clockView(clock, Date.now());
      const remaining = snapshot.turn === "w" ? view.whiteMs : view.blackMs;
      const safetyMs = Math.max(500, Math.min(1e4, Math.round(remaining / 25)));
      const response = await api.playStart({
        fen: snapshot.startFen,
        moves: playGame.getHistory().map((move) => move.uci),
        level: hint ? "max" : playLevelForTurn(),
        safetyMs
      });
      const data = await response.json();
      if (seq !== playSeq) return;
      if (!response.ok || !data.ok) {
        playBusy = false;
        playMessage = (_a = data.error) != null ? _a : "\u0634\u0631\u0648\u0639 \u062C\u0633\u062A\u062C\u0648\u06CC \u0628\u0627\u0632\u06CC \u0646\u0627\u0645\u0648\u0641\u0642 \u0628\u0648\u062F.";
        renderPlayAll();
        return;
      }
      stopPlayPolling();
      playTimer = window.setInterval(() => {
        void pollPlay(seq);
      }, 300);
    } catch (error) {
      if (seq !== playSeq) return;
      playBusy = false;
      playMessage = error instanceof Error ? error.message : String(error);
      renderPlayAll();
    }
  }
  async function pollPlay(seq) {
    var _a, _b, _c, _d, _e, _f;
    if (playPolling) return;
    playPolling = true;
    try {
      const response = await api.playStatus();
      if (!response.ok) throw new Error(await apiErrorMessage(response));
      const data = await response.json();
      if (seq !== playSeq) return;
      const progress = data.progress;
      if (progress.active) {
        if ((_b = (_a = progress.result) == null ? void 0 : _a.arrows) == null ? void 0 : _b.length) {
          setPlayArrows(progress.result.arrows);
        }
        playMessage = "iteration ".concat(westernDigits(progress.processed));
        renderPlayAll();
        return;
      }
      if (!progress.done) return;
      stopPlayPolling();
      playBusy = false;
      const result = progress.result;
      let premoveRan = false;
      if (!result || result.error) {
        playMessage = (_d = (_c = result == null ? void 0 : result.error) != null ? _c : progress.error) != null ? _d : "\u062C\u0633\u062A\u062C\u0648 \u0646\u062A\u06CC\u062C\u0647\u0627\u06CC \u0646\u062F\u0627\u062F.";
        playArrows = [];
      } else if (playHintMode) {
        setPlayArrows(result.arrows);
        const best = (_f = (_e = result.chosen) != null ? _e : result.arrows[0]) != null ? _f : null;
        playMessage = best ? T2(
          lang,
          "\u0631\u0627\u0647\u0646\u0645\u0627: ".concat(sanForUci(best), " (\u062D\u062F\u0627\u06A9\u062B\u0631 \u0642\u062F\u0631\u062A)"),
          "Hint: ".concat(sanForUci(best), " (full strength)")
        ) : T2(lang, "\u0631\u0627\u0647\u0646\u0645\u0627\u06CC\u06CC \u06CC\u0627\u0641\u062A \u0646\u0634\u062F.", "No hint was found.");
      } else {
        setPlayArrows(
          !playAutoApply && (playMode === "pvp" || (playGame == null ? void 0 : playGame.snapshot().turn) === playHumanColor) ? result.arrows : []
        );
        const warning = result.stable ? "" : result.safetyStopped ? " \xB7 \u062A\u0648\u0642\u0641 \u0627\u06CC\u0645\u0646\u06CC \u062F\u0633\u062A\u06AF\u0627\u0647\u060C \u0646\u062A\u06CC\u062C\u0647 \u0646\u0627\u067E\u0627\u06CC\u062F\u0627\u0631" : " \xB7 \u0646\u062A\u06CC\u062C\u0647 \u0646\u0627\u067E\u0627\u06CC\u062F\u0627\u0631";
        playMessage = "".concat(warning);
        if (playAutoApply && result.chosen && playGame && !clockWinner) {
          const mover = playGame.snapshot().turn;
          const applied = playGame.playMove(result.chosen);
          if (applied.ok) {
            animateCapture(applied.move);
            playMoveSound(applied.move.isCapture);
            applyPlayClockForMove(mover);
            playArrows = [];
            clearSelection();
            premoveRan = applyQueuedPremove();
          } else {
            playMessage = "\u062D\u0631\u06A9\u062A \u0627\u0646\u062A\u062E\u0627\u0628\u0634\u062F\u0647 \u0642\u0627\u0646\u0648\u0646\u06CC \u0646\u0628\u0648\u062F \u0648 \u0627\u062C\u0631\u0627 \u0646\u0634\u062F.";
          }
        }
      }
      renderPlayAll();
      if (premoveRan) {
        if (playGame && !playGame.snapshot().isGameOver && !clockWinner) {
          void startPlaySearch(true);
        }
      } else if (!(result == null ? void 0 : result.error) && playAutoApply && playGame && !playGame.snapshot().isGameOver) {
        void startPlaySearch(false);
      }
    } catch (error) {
      if (seq !== playSeq) return;
      stopPlayPolling();
      playBusy = false;
      playMessage = "\u062E\u0637\u0627 \u062F\u0631 \u062C\u0633\u062A\u062C\u0648\u06CC \u0628\u0627\u0632\u06CC: ".concat(error instanceof Error ? error.message : error);
      renderPlayAll();
    } finally {
      playPolling = false;
    }
  }
  function animateCapture(move) {
    var _a;
    if (!move.isCapture || !move.captured) return;
    try {
      if ((_a = window.matchMedia) == null ? void 0 : _a.call(window, "(prefers-reduced-motion: reduce)").matches) return;
    } catch (e2) {
    }
    const square = move.isEnPassant ? "".concat(move.to[0]).concat(move.from[1]) : move.to;
    const source = boardEl.querySelector('[data-square="'.concat(square, '"]'));
    const image = source == null ? void 0 : source.querySelector("img");
    if (!source || !image) return;
    const rect = source.getBoundingClientRect();
    if (rect.width === 0) return;
    const burst = document.createElement("div");
    burst.className = "board-capture-ghost";
    burst.setAttribute("aria-hidden", "true");
    burst.style.left = "".concat(rect.left + rect.width / 2, "px");
    burst.style.top = "".concat(rect.top + rect.height / 2, "px");
    burst.style.width = "".concat(rect.width * 0.88, "px");
    burst.style.height = "".concat(rect.height * 0.88, "px");
    const piece = image.cloneNode();
    piece.alt = "";
    burst.append(piece);
    for (let i2 = 0; i2 < 4; i2 += 1) {
      const spark = document.createElement("span");
      spark.className = "capture-spark";
      burst.append(spark);
    }
    document.body.append(burst);
    window.setTimeout(() => burst.remove(), 560);
  }
  function playCommitMove(uci) {
    if (!playGame || playReviewGame || playOutcome || clockWinner) return;
    premove = null;
    const mover = playGame.snapshot().turn;
    const result = playGame.playMove(uci);
    clearSelection();
    exitPreview();
    if (result.ok) {
      animateCapture(result.move);
      playMoveSound(result.move.isCapture);
      applyPlayClockForMove(mover);
      playSeq++;
      stopPlayPolling();
      playBusy = false;
      playHintMode = false;
      playArrows = [];
      renderPlayAll();
      void startPlaySearch(playMode === "ai");
    }
  }
  function activatePlayGame(source, gameId, orientationOverride, clockOverride) {
    playEnabled = true;
    playGame = source;
    playReviewGame = null;
    playOutcome = null;
    playResignedBy = null;
    clearUserArrows();
    playGameId = gameId;
    playHintMode = false;
    premove = null;
    playArrows = [];
    playMessage = "";
    clockPausedBeforePlay = clockPausedByUser;
    clockWinner = null;
    clock = clockOverride != null ? clockOverride : createClockForSide(
      preferredClockConfig,
      source.snapshot().turn,
      Date.now()
    );
    clockPausedByUser = clockOverride ? !clockOverride.running || Boolean(clockOverride.winner) : source.snapshot().isGameOver;
    const orientation = orientationOverride != null ? orientationOverride : playHumanColor;
    applyPlayerColor(orientation, gameId === null);
    clearSelection();
    persistPlayEnabled(true);
    applySideTab("history");
    renderAll();
    void startPlaySearch(
      playMode === "ai" && source.snapshot().turn !== playHumanColor
    );
  }
  async function enterPlayMode() {
    if (activeGameId) leaveReview();
    playResumeClock = null;
    playResumeMoveCount = 0;
    applySession(enterPlay(currentSession()));
    activatePlayGame(new ChessGame(), null);
  }
  async function exitPlayMode() {
    playSeq++;
    stopPlayPolling();
    playBusy = false;
    try {
      await api.playExit();
    } catch (e2) {
    }
    applySession(exitPlay(currentSession()));
    playGame = null;
    playReviewGame = null;
    playOutcome = null;
    playResignedBy = null;
    playResumeClock = null;
    playResumeMoveCount = 0;
    playHintMode = false;
    premove = null;
    playArrows = [];
    playMessage = "";
    clockPausedByUser = clockPausedBeforePlay;
    persistPlayEnabled(false);
    clearSelection();
    applySideTab("analysis");
    renderAll();
    void requestAnalysis();
  }
  function commitMove(uci) {
    if (playEnabled && playGame) {
      playCommitMove(uci);
      return;
    }
    const mover = game.snapshot().turn;
    const result = game.playMove(uci);
    if (result.ok) animateCapture(result.move);
    if (result.ok && !boardSession.previewFen && !activeGameId && !clockWinner) {
      playMoveSound(result.move.isCapture);
      clock = applyMoveClock(clock, mover, Date.now());
      applyClockWinner();
    }
    clearSelection();
    exitPreview();
    renderAll();
    if (result.ok) void requestAnalysis();
  }
  function handleSquareClick(square) {
    if (boardSession.previewFen || clockWinner) return;
    if (activeGameId && !playEnabled) {
      showSavedMessage("\u062F\u0631 \u062D\u0627\u0644\u062A \u0628\u0627\u0632\u0628\u06CC\u0646\u06CC \u0646\u0645\u06CC\u062A\u0648\u0627\u0646 \u062D\u0631\u06A9\u062A \u062C\u062F\u06CC\u062F \u0632\u062F. \u0627\u0628\u062A\u062F\u0627 \u0628\u0647 \u0628\u0627\u0632\u06CC \u062C\u062F\u06CC\u062F \u0628\u0627\u0632\u06AF\u0631\u062F\u06CC\u062F.");
      return;
    }
    if (playEnabled) {
      if (!playGame) return;
      if (playOutcome) return;
      if (playReviewGame) {
        playMessage = T2(lang, "\u0627\u0628\u062A\u062F\u0627 \u0628\u0647 \u0628\u0627\u0632\u06CC \u0632\u0646\u062F\u0647 \u0628\u0627\u0632\u06AF\u0631\u062F\u06CC\u062F", "Return to the live game first");
        renderPlayAll();
        return;
      }
      if (premoveAllowed()) {
        handlePremoveClick(square);
        return;
      }
      if (playMode === "ai" && playGame.snapshot().turn !== playHumanColor) return;
      if (playBusy && playAutoApply) return;
    }
    const activeGame = playEnabled && playGame ? playGame : game;
    const snapshot = activeGame.snapshot();
    if (snapshot.isGameOver) return;
    const selected = boardSession.selected;
    if (selected) {
      const exact = boardSession.targets.find((move) => move.slice(0, 4) === "".concat(selected).concat(square));
      if (exact) {
        const promotions = boardSession.targets.filter(
          (move) => move.slice(0, 4) === "".concat(selected).concat(square) && move.length === 5
        );
        if (promotions.length > 0) {
          promotionTarget = { from: selected, to: square };
          promotionModal.hidden = false;
          return;
        }
        commitMove("".concat(selected).concat(square));
        return;
      }
    }
    const piece = pieceAt(activeGame.getBoard(), square);
    if (piece && piece.color === snapshot.turn) {
      boardSession.select(square, activeGame.getLegalMoves(square));
    } else {
      clearSelection();
    }
    renderAll();
  }
  function showPreview(title, pv, baseFen) {
    if (pv.length === 0) return;
    try {
      const temp = new Chess(baseFen != null ? baseFen : game.getFen());
      for (const uci of pv) temp.move(uciToDescriptor(uci));
      const fen = temp.fen();
      boardSession.showPreview({ fen, pv, title });
      renderAll();
      void requestAnalysis({
        positionCommand: "position fen ".concat(fen),
        fen
      });
    } catch (e2) {
      boardSession.exitPreview();
      renderAll();
      void requestAnalysis();
    }
  }
  var boardDrag = null;
  var arrowDrag = null;
  var suppressBoardClick = false;
  var suppressBoardClickTimer = null;
  function dragContext() {
    if (boardSession.previewFen || clockWinner || activeGameId && !playEnabled) return null;
    if (playEnabled) {
      if (!playGame || playReviewGame || playOutcome) return null;
      if (playMode === "ai" && playGame.snapshot().turn !== playHumanColor) {
        return premoveAllowed() ? { game: playGame, premove: true } : null;
      }
      if (playBusy && playAutoApply) return null;
      return { game: playGame, premove: false };
    }
    return { game, premove: false };
  }
  function clearBoardDrag(keepGhost = false) {
    if (boardDrag == null ? void 0 : boardDrag.tiltTimer) clearTimeout(boardDrag.tiltTimer);
    if ((boardDrag == null ? void 0 : boardDrag.ghost) && !keepGhost) boardDrag.ghost.remove();
    boardEl.querySelectorAll(".drag-origin, .drag-legal").forEach((square) => {
      square.classList.remove("drag-origin", "drag-legal");
    });
    boardDrag = null;
  }
  function settleDragGhost(ghost, target, landedSquare) {
    if (!ghost) return;
    if (target) {
      const rect = target.getBoundingClientRect();
      ghost.style.left = "".concat(rect.left + rect.width / 2, "px");
      ghost.style.top = "".concat(rect.top + rect.height / 2, "px");
    }
    const landing = landedSquare ? boardEl.querySelector('[data-square="'.concat(landedSquare, '"]')) : null;
    landing == null ? void 0 : landing.classList.add("drag-landing");
    ghost.classList.add("drag-settle");
    ghost.style.transform = "translate(-50%, -50%) scale(1) rotate(0deg)";
    window.setTimeout(() => {
      ghost.remove();
      landing == null ? void 0 : landing.classList.remove("drag-landing");
    }, 140);
  }
  function boardSquareAt(x2, y2) {
    var _a, _b;
    return (_b = (_a = document.elementFromPoint(x2, y2)) == null ? void 0 : _a.closest("[data-square]")) != null ? _b : null;
  }
  function onBoardPointerDown(event) {
    if (event.button === 2) {
      const square2 = event.target.closest("[data-square]");
      const from2 = square2 == null ? void 0 : square2.dataset.square;
      if (!square2 || !from2) return;
      event.preventDefault();
      arrowDrag = {
        pointerId: event.pointerId,
        from: from2,
        startX: event.clientX,
        startY: event.clientY
      };
      return;
    }
    if (event.button !== 0 || boardDrag) return;
    const square = event.target.closest("[data-square]");
    const from = square == null ? void 0 : square.dataset.square;
    if (!square || !from) return;
    const context = dragContext();
    if (!context) return;
    const piece = pieceAt(context.game.getBoard(), from);
    const moverColor = context.premove ? playHumanColor : context.game.snapshot().turn;
    if (!piece || piece.color !== moverColor) return;
    const moves = context.premove ? premoveMoves(context.game.getFen(), playHumanColor, from) : context.game.getLegalMoves(from);
    if (moves.length === 0) return;
    boardDrag = {
      pointerId: event.pointerId,
      from,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      offsetY: event.pointerType === "mouse" ? 0 : -18,
      premove: context.premove,
      moves,
      ghost: null,
      moved: false,
      tiltTimer: null
    };
  }
  function onBoardPointerMove(event) {
    var _a;
    const drag = boardDrag;
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (!drag.moved && Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 5) return;
    if (!drag.moved) {
      drag.moved = true;
      const origin = boardEl.querySelector('[data-square="'.concat(drag.from, '"]'));
      const pieceImage = origin == null ? void 0 : origin.querySelector("img");
      if (!origin || !pieceImage) {
        clearBoardDrag();
        return;
      }
      origin.classList.add("drag-origin");
      for (const move of drag.moves) {
        (_a = boardEl.querySelector('[data-square="'.concat(move.slice(2, 4), '"]'))) == null ? void 0 : _a.classList.add("drag-legal");
      }
      drag.ghost = pieceImage.cloneNode();
      drag.ghost.className = "board-drag-ghost";
      drag.ghost.setAttribute("aria-hidden", "true");
      drag.ghost.style.width = "".concat(origin.getBoundingClientRect().width * 0.88, "px");
      drag.ghost.style.height = "".concat(origin.getBoundingClientRect().height * 0.88, "px");
      drag.ghost.style.transform = "translate(-50%, -50%) scale(1.02)";
      document.body.append(drag.ghost);
    }
    event.preventDefault();
    if (drag.ghost) {
      const dx = event.clientX - drag.lastX;
      drag.lastX = event.clientX;
      const tilt = Math.max(-16, Math.min(16, dx * 1.7));
      const scale = 1.12 + Math.min(Math.abs(dx) * 4e-3, 0.05);
      const boardRect = boardEl.getBoundingClientRect();
      const pieceW = parseFloat(drag.ghost.style.width) || 0;
      const pieceH = parseFloat(drag.ghost.style.height) || 0;
      const marginW = pieceW / 2 * 1.45;
      const marginH = pieceH / 2 * 1.45;
      const x2 = Math.max(
        boardRect.left + marginW,
        Math.min(boardRect.right - marginW, event.clientX)
      );
      const y2 = Math.max(
        boardRect.top + marginH,
        Math.min(boardRect.bottom - marginH, event.clientY + drag.offsetY)
      );
      drag.ghost.style.left = "".concat(x2, "px");
      drag.ghost.style.top = "".concat(y2, "px");
      drag.ghost.style.transform = "translate(-50%, -50%) scale(".concat(scale.toFixed(2), ") rotate(").concat(tilt.toFixed(1), "deg)");
      if (drag.tiltTimer) clearTimeout(drag.tiltTimer);
      drag.tiltTimer = setTimeout(() => {
        if (drag.ghost) {
          drag.ghost.style.transform = "translate(-50%, -50%) scale(1.12) rotate(0deg)";
        }
      }, 110);
    }
  }
  function finishBoardPointer(event, cancelled = false) {
    var _a;
    const drag = boardDrag;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const moved = drag.moved;
    const from = drag.from;
    const isPremove = drag.premove;
    const destination = moved ? (_a = boardSquareAt(event.clientX, event.clientY)) == null ? void 0 : _a.dataset.square : void 0;
    const legalMove = destination ? drag.moves.find((move) => move.slice(2, 4) === destination) : void 0;
    const ghost = drag.ghost;
    const fromSquare = boardEl.querySelector('[data-square="'.concat(from, '"]'));
    const toSquare = destination ? boardEl.querySelector('[data-square="'.concat(destination, '"]')) : null;
    clearBoardDrag(true);
    if (!moved) {
      ghost == null ? void 0 : ghost.remove();
      return;
    }
    event.preventDefault();
    suppressBoardClick = true;
    if (suppressBoardClickTimer) clearTimeout(suppressBoardClickTimer);
    suppressBoardClickTimer = setTimeout(() => {
      suppressBoardClick = false;
      suppressBoardClickTimer = null;
    }, 350);
    if (cancelled) {
      settleDragGhost(ghost, fromSquare);
      return;
    }
    if (!legalMove || !destination) {
      settleDragGhost(ghost, fromSquare);
      dismissUserArrows();
      handleSquareClick(from);
      return;
    }
    if (isPremove) {
      if (queuePremove(from, destination)) {
        renderPlayAll();
        settleDragGhost(
          ghost,
          boardEl.querySelector('[data-square="'.concat(destination, '"]')),
          destination
        );
      } else {
        settleDragGhost(ghost, fromSquare);
      }
      return;
    }
    const promotionMoves = drag.moves.filter(
      (move) => move.slice(2, 4) === destination && move.length === 5
    );
    if (promotionMoves.length > 0) {
      settleDragGhost(ghost, toSquare);
      dismissUserArrows();
      promotionTarget = { from, to: destination };
      promotionModal.hidden = false;
      return;
    }
    commitMove(legalMove.slice(0, 4));
    settleDragGhost(ghost, toSquare, destination);
  }
  boardEl.addEventListener("dragstart", (event) => event.preventDefault());
  boardEl.addEventListener("dblclick", (event) => event.preventDefault());
  boardEl.addEventListener("contextmenu", (event) => event.preventDefault());
  window.addEventListener("pointerup", (event) => {
    var _a;
    const drag = arrowDrag;
    if (!drag || drag.pointerId !== event.pointerId) return;
    arrowDrag = null;
    const clickOnly = Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 6;
    if (clickOnly && cancelPremove()) {
      renderPlayAll();
      return;
    }
    const target = (_a = boardSquareAt(event.clientX, event.clientY)) == null ? void 0 : _a.dataset.square;
    const active = isPlayView() ? playReviewGame != null ? playReviewGame : playGame : game;
    if (!target || !active) return;
    if (!showArrows) showArrows = true;
    const fen = active.getFen();
    if (target === drag.from) {
      clearUserArrows();
      userArrowFen = fen;
    } else {
      const index = userArrows.findIndex(
        (arrow) => arrow.from === drag.from && arrow.to === target
      );
      if (index >= 0) userArrows.splice(index, 1);
      else userArrows.push({ from: drag.from, to: target });
      userArrowFen = fen;
    }
    renderAll();
  });
  window.addEventListener("pointercancel", () => {
    arrowDrag = null;
  });
  boardEl.addEventListener("click", (event) => {
    if (event.detail > 1) return;
    if (suppressBoardClick) {
      suppressBoardClick = false;
      if (suppressBoardClickTimer) clearTimeout(suppressBoardClickTimer);
      suppressBoardClickTimer = null;
      return;
    }
    const squareEl = event.target.closest("[data-square]");
    if (squareEl == null ? void 0 : squareEl.dataset.square) {
      dismissUserArrows();
      handleSquareClick(squareEl.dataset.square);
    }
  });
  function onMoveNavigationKey(event) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const target = event.target;
    if (target && typeof target.closest === "function" && target.closest("input, textarea, select, [contenteditable='true']")) {
      return;
    }
    if (document.querySelector(".modal:not([hidden])")) return;
    const source = isPlayView() ? playReviewGame != null ? playReviewGame : playGame : game;
    if (!source) return;
    const action = moveKeyAction(event.key);
    if (!action) return;
    const snapshot = source.snapshot();
    const nav = navigationDisabled({
      cursor: snapshot.cursor,
      moveCount: snapshot.moves.length,
      inPreview: Boolean(boardSession.previewFen)
    });
    if (action === "prev" && nav.prev || action === "next" && nav.next) return;
    event.preventDefault();
    reviewNavigate(action);
  }
  document.addEventListener("keydown", onMoveNavigationKey);
  boardEl.addEventListener("pointerdown", onBoardPointerDown);
  window.addEventListener("pointermove", onBoardPointerMove, { passive: false });
  window.addEventListener("pointerup", (event) => finishBoardPointer(event));
  window.addEventListener("pointercancel", (event) => finishBoardPointer(event, true));
  moveListEl.addEventListener("click", (event) => {
    const button = event.target.closest("[data-ply]");
    if (!button) return;
    const ply = Number(button.dataset.ply);
    if (isPlayView()) {
      const review = playReviewGame != null ? playReviewGame : enterPlayReview();
      if (!review) return;
      const before2 = review.snapshot().cursor;
      exitPreview();
      clearSelection();
      review.goToPly(ply);
      const after2 = review.snapshot().cursor;
      playHistoryMoveSound(before2, after2, review);
      renderPlayAll();
      animateHistoryMove(before2, after2, review);
      return;
    }
    const before = game.snapshot().cursor;
    exitPreview();
    clearSelection();
    game.goToPly(ply);
    const after = game.snapshot().cursor;
    playHistoryMoveSound(before, after);
    renderAll();
    void requestAnalysis();
    animateHistoryMove(before, after);
  });
  analysisBody.addEventListener("click", (event) => {
    var _a, _b;
    const button = event.target.closest("[data-pv]");
    if (!(button == null ? void 0 : button.dataset.pv)) return;
    const pv = button.dataset.pv.split(" ").filter(Boolean);
    showPreview((_b = (_a = button.querySelector(".pv")) == null ? void 0 : _a.textContent) != null ? _b : "\u062E\u0637 \u067E\u06CC\u0634\u0646\u0647\u0627\u062F\u06CC", pv);
  });
  gameAnalysisGraph == null ? void 0 : gameAnalysisGraph.addEventListener("click", (event) => {
    const target = event.target.closest("[data-graph-ply]");
    if (!target) return;
    const ply = Number(target.getAttribute("data-graph-ply"));
    if (!Number.isInteger(ply)) return;
    const before = game.snapshot().cursor;
    exitPreview();
    clearSelection();
    game.goToPly(ply);
    const after = game.snapshot().cursor;
    playHistoryMoveSound(before, after);
    renderAll();
    void requestAnalysis();
    animateHistoryMove(before, after);
  });
  gameAnalysisMoves.addEventListener("click", (event) => {
    const button = event.target.closest("[data-analysis-ply]");
    if (!button) return;
    const ply = Number(button.dataset.analysisPly);
    const before = game.snapshot().cursor;
    exitPreview();
    clearSelection();
    game.goToPly(ply);
    const after = game.snapshot().cursor;
    playHistoryMoveSound(before, after);
    renderAll();
    void requestAnalysis();
    animateHistoryMove(before, after);
  });
  gameAnalysisCurrent.addEventListener("click", (event) => {
    const button = event.target.closest("[data-analysis-pv]");
    if (!(button == null ? void 0 : button.dataset.analysisPv)) return;
    const pv = button.dataset.analysisPv.split(" ").filter(Boolean);
    showPreview("\u0627\u062F\u0627\u0645\u0647 \u067E\u06CC\u0634\u0646\u0647\u0627\u062F\u06CC \u0645\u0648\u062A\u0648\u0631", pv, button.dataset.analysisFen);
  });
  gameAnalysisModeSelect.addEventListener("change", () => {
    gameAnalysisMode = gameAnalysisModeSelect.value === "deep" ? "deep" : "fast";
    try {
      localStorage.setItem(GAME_ANALYSIS_MODE_KEY, gameAnalysisMode);
    } catch (e2) {
    }
    resetGameAnalysis();
    renderAll();
  });
  gameAnalysisStart.addEventListener("click", () => {
    void startGameAnalysis();
  });
  gameAnalysisStop.addEventListener("click", () => {
    void stopGameAnalysis();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && gameAnalysisProgress.active && !wakeLockHeld) {
      void stopGameAnalysis();
    }
  });
  btnReviewNew.addEventListener("click", () => {
    if (isPlayView() && playReviewGame) {
      exitPlayReview();
      return;
    }
    leaveReview();
  });
  el("btn-new-game-cancel").addEventListener("click", closeNewGameDialog);
  newGameModal.addEventListener("click", (event) => {
    const target = event.target;
    const choice = target.closest("[data-player-color]");
    if (choice == null ? void 0 : choice.dataset.playerColor) {
      startNewGameWithColor(normalizePlayerColor(choice.dataset.playerColor));
      return;
    }
    if (target === newGameModal) closeNewGameDialog();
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
        if (playEnabled) void exitPlayMode();
        else if (activeGameId) leaveReview();
        else selectSideTab("analysis");
      } else if (item === "play") {
        if (activeGameId) leaveReview();
        if (!playEnabled) void enterPlayMode();
      } else if (item === "settings") {
        selectSideTab("settings", true);
      }
      setMenuOpen(false);
    });
  });
  document.addEventListener("click", (event) => {
    if (!appMenu.classList.contains("open")) return;
    if (!event.target.closest(".topbar")) setMenuOpen(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      setMenuOpen(false);
      if (cancelPremove()) {
        renderPlayAll();
        return;
      }
      if (playReviewGame) {
        exitPlayReview();
        return;
      }
      if (layoutMode === "theater" && !document.querySelector(".modal:not([hidden])")) {
        applyLayoutMode(layoutBeforeTheater);
      }
      return;
    }
    if (event.key.toLowerCase() !== "f") return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const target = event.target;
    if (target && typeof target.closest === "function" && target.closest("input, textarea, select, [contenteditable='true']")) {
      return;
    }
    if (document.querySelector(".modal:not([hidden])")) return;
    event.preventDefault();
    applyLayoutMode(layoutMode === "theater" ? layoutBeforeTheater : "theater");
  });
  langSwitch.addEventListener("click", (event) => {
    const button = event.target.closest("[data-lang]");
    if (!button) return;
    const next = button.dataset.lang;
    if ((next === "fa" || next === "en") && next !== lang) applyLanguage(next);
  });
  sideNavEl.addEventListener("click", (event) => {
    const button = event.target.closest("[data-side-nav]");
    if (!button) return;
    const tab = button.dataset.sideNav;
    if (tab) selectSideTab(tab, true);
  });
  btnTopSettings.addEventListener("click", () => {
    setMenuOpen(false);
    selectSideTab("settings", true);
  });
  settingPlayerColor.addEventListener("change", () => {
    applyPlayerColor(normalizePlayerColor(settingPlayerColor.value), true);
  });
  updatePlayModeUi();
  settingPlayMode.addEventListener("change", () => {
    playMode = settingPlayMode.value === "pvp" ? "pvp" : "ai";
    try {
      localStorage.setItem(PLAY_MODE_KEY, playMode);
    } catch (e2) {
    }
    updatePlayModeUi();
    premove = null;
    playArrows = [];
    if (playEnabled && playGame) {
      renderPlayAll();
      void startPlaySearch(
        playMode === "ai" && playGame.snapshot().turn !== playHumanColor
      );
    }
  });
  settingPlayHumanColor.value = playHumanColor;
  settingPlayHumanColor.addEventListener("change", () => {
    playHumanColor = settingPlayHumanColor.value === "b" ? "b" : "w";
    try {
      localStorage.setItem(PLAY_HUMAN_COLOR_KEY, playHumanColor);
    } catch (e2) {
    }
    applyPlayerColor(playHumanColor, true);
    premove = null;
    playArrows = [];
    if (playEnabled && playGame) {
      renderPlayAll();
      void startPlaySearch(
        playMode === "ai" && playGame.snapshot().turn !== playHumanColor
      );
    }
  });
  fillPlayLevelSelect(settingPlayPlayerLevel, playPlayerLevel);
  fillPlayLevelSelect(settingPlayOpponentLevel, playOpponentLevel);
  settingPlayEnabled.addEventListener("change", () => {
    if (settingPlayEnabled.checked === playEnabled) return;
    if (settingPlayEnabled.checked) {
      if (activeGameId) leaveReview();
      void enterPlayMode();
    } else {
      void exitPlayMode();
    }
  });
  settingPlayPremoves.addEventListener("change", () => {
    playPremovesEnabled = settingPlayPremoves.checked;
    persistFlag(PREMOVES_KEY, playPremovesEnabled);
    if (!playPremovesEnabled) premove = null;
    if (playEnabled && playGame) renderPlayAll();
  });
  settingPlayPlayerLevel.addEventListener("change", () => {
    const value = settingPlayPlayerLevel.value;
    playPlayerLevel = value === "max" ? "max" : Number(value);
    persistPlayLevel(PLAY_PLAYER_LEVEL_KEY, playPlayerLevel);
    playArrows = [];
    if (playEnabled) {
      renderPlayAll();
      void startPlaySearch(false);
    }
  });
  settingPlayOpponentLevel.addEventListener("change", () => {
    const value = settingPlayOpponentLevel.value;
    playOpponentLevel = value === "max" ? "max" : Number(value);
    persistPlayLevel(PLAY_OPPONENT_LEVEL_KEY, playOpponentLevel);
    playArrows = [];
    if (playEnabled) {
      renderPlayAll();
      void startPlaySearch(false);
    }
  });
  btnPlayStop.addEventListener("click", () => {
    void api.playStop().then(() => {
      playSeq++;
      stopPlayPolling();
      playBusy = false;
      playMessage = "\u062C\u0633\u062A\u062C\u0648 \u062A\u0648\u0633\u0637 \u06A9\u0627\u0631\u0628\u0631 \u0645\u062A\u0648\u0642\u0641 \u0634\u062F.";
      if (playEnabled) renderPlayAll();
    }).catch(() => void 0);
  });
  btnPlayDraw == null ? void 0 : btnPlayDraw.addEventListener("click", drawPlay);
  btnPlayResign == null ? void 0 : btnPlayResign.addEventListener("click", resignPlay);
  btnPlayRematch == null ? void 0 : btnPlayRematch.addEventListener("click", rematchPlay);
  btnPlayHint == null ? void 0 : btnPlayHint.addEventListener("click", requestHint);
  btnPlayTakeback == null ? void 0 : btnPlayTakeback.addEventListener("click", takebackPlay);
  settingCoordinates == null ? void 0 : settingCoordinates.addEventListener("change", () => {
    showCoordinates = Boolean(settingCoordinates.checked);
    persistFlag(COORDINATES_KEY, showCoordinates);
    applyBoardDisplay();
  });
  settingLastMove == null ? void 0 : settingLastMove.addEventListener("change", () => {
    highlightLastMove = Boolean(settingLastMove.checked);
    persistFlag(LAST_MOVE_KEY, highlightLastMove);
    applyBoardDisplay();
  });
  settingPieceAnimations == null ? void 0 : settingPieceAnimations.addEventListener("change", () => {
    pieceAnimations = Boolean(settingPieceAnimations.checked);
    persistFlag(ANIMATIONS_KEY, pieceAnimations);
    applyBoardDisplay();
  });
  settingBoardSkin.addEventListener("change", () => {
    const value = settingBoardSkin.value;
    boardSkin = BOARD_SKINS.includes(value) ? value : "classic";
    try {
      localStorage.setItem(BOARD_SKIN_KEY, boardSkin);
    } catch (e2) {
    }
    applyBoardSkin();
    renderAll();
  });
  var changeLayout = (value) => {
    if (LAYOUT_MODES.includes(value)) {
      applyLayoutMode(value);
    }
  };
  settingLayoutMode == null ? void 0 : settingLayoutMode.addEventListener("change", () => {
    changeLayout(settingLayoutMode.value);
    settingLayoutMode.blur();
  });
  settingTheme == null ? void 0 : settingTheme.addEventListener("change", () => {
    const value = settingTheme.value;
    applyTheme(THEME_MODES.includes(value) ? value : "system");
    settingTheme.blur();
  });
  layoutSelect == null ? void 0 : layoutSelect.addEventListener("change", () => {
    changeLayout(layoutSelect.value);
    layoutSelect.blur();
  });
  btnExitFocus == null ? void 0 : btnExitFocus.addEventListener("click", () => {
    applyLayoutMode(layoutBeforeTheater);
  });
  document.addEventListener("change", (event) => {
    var _a;
    const target = event.target;
    if ((target == null ? void 0 : target.tagName) === "SELECT" && target.closest(".topbar, .settings-panel")) {
      (_a = target.blur) == null ? void 0 : _a.call(target);
    }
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
  settingWakeLock.addEventListener("change", () => {
    wakeLockEnabled = settingWakeLock.checked;
    persistWakeLockEnabled(wakeLockEnabled);
    if (!wakeLockEnabled) void setWakeLock(false);
    renderWakeLockStatus(null);
  });
  settingMoveSounds.checked = moveSoundsEnabled();
  settingMoveSounds.addEventListener("change", () => {
    setMoveSoundsEnabled(settingMoveSounds.checked);
  });
  btnTestMoveSound.addEventListener("click", () => {
    prepareMoveSound();
    playMoveSound();
    window.setTimeout(() => playMoveSound(true), 160);
  });
  el("btn-exit-preview").addEventListener("click", () => {
    exitPreview();
    renderAll();
    void requestAnalysis();
  });
  promotionModal.querySelectorAll("[data-promo]").forEach((button) => {
    button.addEventListener("click", () => {
      if (!promotionTarget) return;
      const uci = "".concat(promotionTarget.from).concat(promotionTarget.to).concat(button.dataset.promo);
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
    } catch (e2) {
    }
    if (!query.includes("diag")) return;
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
        const node2 = el(id);
        let style = {};
        try {
          const computed = window.getComputedStyle(node2);
          const rect = node2.getBoundingClientRect();
          const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
          style = {
            pointerEvents: computed.pointerEvents,
            visibility: computed.visibility,
            opacity: computed.opacity,
            rect: "".concat(Math.round(rect.width), "x").concat(Math.round(rect.height)),
            hit: hit ? "".concat(hit.tagName, "#").concat(hit.id || "-") : "none"
          };
        } catch (e2) {
        }
        return {
          id,
          disabled: node2.disabled,
          hidden: node2.hidden,
          ariaDisabled: node2.getAttribute("aria-disabled"),
          ...style
        };
      });
      panel.textContent = JSON.stringify(
        {
          playEnabled,
          playGame: Boolean(playGame),
          activeGameId,
          inPreview: Boolean(boardSession.previewFen),
          locked: isPlayView(),
          cursor: snapshot.cursor,
          moveCount: snapshot.moves.length,
          playerColor,
          savedBoardOrientation,
          flipped: boardColumn.classList.contains("flipped"),
          nav: buttons
        },
        null,
        1
      );
    };
    refresh();
    window.setInterval(refresh, 500);
  }
  function sessionStore() {
    try {
      return localStorage;
    } catch (e2) {
      return null;
    }
  }
  function sessionClock() {
    const running = clock.running && clock.deadlineAt !== null;
    return {
      initialSeconds: clock.initialSeconds,
      incrementSeconds: clock.incrementSeconds,
      whiteRemainingMs: clock.whiteRemainingMs,
      blackRemainingMs: clock.blackRemainingMs,
      active: clock.active,
      winner: clock.winner,
      running,
      deadlineAt: running ? clock.deadlineAt : null
    };
  }
  function currentSessionSnapshot() {
    var _a;
    const mode = activeGameId ? "review" : isPlayView() ? "play" : "analysis";
    const live = mode === "play" ? playGame : game;
    const snapshot = live == null ? void 0 : live.snapshot();
    return {
      version: 1,
      mode,
      pgn: mode !== "play" && (game.getHistory().length > 0 || game.snapshot().startFen !== STANDARD_FEN) ? game.exportFullPgn() : null,
      cursor: (_a = snapshot == null ? void 0 : snapshot.cursor) != null ? _a : 0,
      activeGameId,
      playGameId,
      playEnabled,
      playerColor,
      savedBoardOrientation,
      activeSideTab,
      currentSavedName,
      whiteName: saveWhite.value,
      blackName: saveBlack.value,
      result: saveResult.value,
      clock: sessionClock(),
      clockPausedByUser,
      clockWinner,
      clockPausedBeforePlay,
      reviewReturn,
      play: mode === "play" && playGame ? {
        pgn: playGame.exportFullPgn(),
        playGameId,
        playMode,
        playHumanColor,
        playPlayerLevel,
        playOpponentLevel,
        resumeClock: playResumeClock,
        resumeMoveCount: playResumeMoveCount
      } : null
    };
  }
  function persistSessionNow() {
    if (!sessionReady) return;
    if (sessionSaveTimer !== null) {
      clearTimeout(sessionSaveTimer);
      sessionSaveTimer = null;
    }
    try {
      const snapshot = currentSessionSnapshot();
      const payload = JSON.stringify(snapshot);
      if (payload === lastSessionPayload) return;
      if (writeSessionSnapshot(sessionStore(), snapshot)) {
        lastSessionPayload = payload;
      }
    } catch (e2) {
    }
  }
  function scheduleSessionSave() {
    if (!sessionReady || sessionSaveTimer !== null) return;
    sessionSaveTimer = setTimeout(() => {
      sessionSaveTimer = null;
      persistSessionNow();
    }, 150);
  }
  function clockFromSession(value) {
    if (!value) return null;
    const saved = normalizeSavedClock(value);
    if (!saved) return null;
    const deadlineAt = value.running ? value.deadlineAt : null;
    const running = deadlineAt !== null;
    return {
      ...saved,
      running,
      deadlineAt: running ? deadlineAt : null
    };
  }
  function restoreSessionSnapshot() {
    var _a;
    const store = sessionStore();
    const snapshot = readSessionSnapshot(store);
    if (!snapshot) {
      sessionReady = true;
      return false;
    }
    let playTarget = null;
    let mainPgn = null;
    try {
      if (snapshot.mode === "play" && snapshot.play) {
        playTarget = new ChessGame();
        playTarget.importPgn(snapshot.play.pgn);
      } else if (snapshot.pgn) {
        const probe = new ChessGame();
        probe.importPgn(snapshot.pgn);
        mainPgn = snapshot.pgn;
      }
    } catch (e2) {
      clearSessionSnapshot(store);
      sessionReady = true;
      return false;
    }
    saveWhite.value = snapshot.whiteName || T2(lang, "\u0633\u0641\u06CC\u062F", "White");
    saveBlack.value = snapshot.blackName || T2(lang, "\u0633\u06CC\u0627\u0647", "Black");
    saveResult.value = snapshot.result;
    currentSavedName = snapshot.currentSavedName;
    activeSideTab = snapshot.activeSideTab;
    playerColor = normalizePlayerColor(snapshot.playerColor);
    savedBoardOrientation = snapshot.savedBoardOrientation;
    clockPausedByUser = snapshot.clockPausedByUser;
    clockWinner = snapshot.clockWinner;
    clockPausedBeforePlay = snapshot.clockPausedBeforePlay;
    const restoredClock = clockFromSession(snapshot.clock);
    if (snapshot.mode === "play" && snapshot.play && playTarget) {
      activeGameId = null;
      playEnabled = true;
      playGame = playTarget;
      playGameId = snapshot.play.playGameId;
      playMode = snapshot.play.playMode;
      playHumanColor = snapshot.play.playHumanColor;
      playPlayerLevel = snapshot.play.playPlayerLevel;
      playOpponentLevel = snapshot.play.playOpponentLevel;
      playResumeClock = snapshot.play.resumeClock;
      playResumeMoveCount = snapshot.play.resumeMoveCount;
      playArrows = [];
      playMessage = "";
      playBusy = false;
      applySession({
        activeGameId: null,
        playGameId: snapshot.play.playGameId,
        playEnabled: true
      });
      savedBoardOrientation = null;
      activeSideTab = "history";
      clock = restoredClock != null ? restoredClock : createClockForSide(
        preferredClockConfig,
        playTarget.snapshot().turn,
        Date.now()
      );
      clockWinner = clock.winner;
      clockPausedByUser = !clock.running || Boolean(clock.winner);
    } else {
      activeGameId = snapshot.activeGameId;
      playEnabled = false;
      playGame = null;
      playGameId = null;
      if (mainPgn) {
        game.importPgn(mainPgn);
        game.goToPly(Math.min(snapshot.cursor, game.getHistory().length));
      } else {
        game.newGame();
      }
      clock = restoredClock != null ? restoredClock : createClockForSide(
        preferredClockConfig,
        game.snapshot().turn,
        Date.now()
      );
      clockWinner = (_a = snapshot.clockWinner) != null ? _a : clock.winner;
      savedBoardOrientation = snapshot.savedBoardOrientation;
      reviewReturn = snapshot.reviewReturn;
      applySession({
        activeGameId: snapshot.activeGameId,
        playGameId: null,
        playEnabled: false
      });
    }
    resetGameAnalysis(false);
    clearSelection();
    exitPreview();
    lastSessionPayload = null;
    sessionReady = true;
    return true;
  }
  function openFenDialog() {
    var _a;
    if (!fenModal || !fenInput) return;
    const source = playEnabled ? (_a = playReviewGame != null ? playReviewGame : playGame) != null ? _a : game : game;
    fenInput.value = source.getFen();
    if (fenError) {
      fenError.hidden = true;
      fenError.textContent = "";
    }
    fenModal.hidden = false;
    fenInput.focus();
    fenInput.select();
  }
  function closeFenDialog() {
    if (fenModal) fenModal.hidden = true;
  }
  async function loadFenFromDialog() {
    if (!fenInput) return;
    const fen = fenInput.value.trim();
    const fail = (fa, en) => {
      if (!fenError) return;
      fenError.textContent = T2(lang, fa, en);
      fenError.hidden = false;
    };
    if (!fen) {
      fail("FEN \u0631\u0627 \u0648\u0627\u0631\u062F \u06A9\u0646\u06CC\u062F.", "Enter a FEN.");
      return;
    }
    try {
      new Chess(fen);
    } catch (e2) {
      fail("FEN \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A. \u0634\u0634 \u0641\u06CC\u0644\u062F \u0645\u0639\u062A\u0628\u0631 \u0648\u0627\u0631\u062F \u06A9\u0646\u06CC\u062F.", "Invalid FEN. Enter six valid fields.");
      return;
    }
    if (playEnabled) await exitPlayMode();
    activeGameId = null;
    playEnabled = false;
    playGame = null;
    playReviewGame = null;
    playGameId = null;
    reviewReturn = null;
    currentSavedName = null;
    savedBoardOrientation = null;
    try {
      game.loadFen(fen);
      clearUserArrows();
    } catch (e2) {
      fail("FEN \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A. \u0634\u0634 \u0641\u06CC\u0644\u062F \u0645\u0639\u062A\u0628\u0631 \u0648\u0627\u0631\u062F \u06A9\u0646\u06CC\u062F.", "Invalid FEN. Enter six valid fields.");
      return;
    }
    applySession({ activeGameId: null, playGameId: null, playEnabled: false });
    clock = createClockForSide(
      preferredClockConfig,
      game.snapshot().turn,
      Date.now()
    );
    clockPausedByUser = true;
    clockWinner = null;
    saveResult.value = "*";
    resetGameAnalysis();
    clearSelection();
    exitPreview();
    applySideTab("analysis");
    closeFenDialog();
    renderAll();
    void requestAnalysis();
  }
  function openSaveModal() {
    saveName.value = currentSavedName != null ? currentSavedName : "";
    saveModal.hidden = false;
  }
  function openRenameModal(id) {
    const item = savedGames.find((candidate) => candidate.id === id);
    if (!item) return;
    pendingRenameId = id;
    renameInput.value = displayGameName(item.name, item.createdAt);
    renameModal.hidden = false;
  }
  async function confirmRename() {
    var _a;
    const id = pendingRenameId;
    if (!id) return;
    pendingRenameId = null;
    renameModal.hidden = true;
    try {
      const response = await api.renameGame(id, renameInput.value);
      const data = await response.json();
      if (!response.ok || !data.ok || !data.game) {
        throw new Error((_a = data.error) != null ? _a : "\u062A\u063A\u06CC\u06CC\u0631 \u0646\u0627\u0645 \u0628\u0627\u0632\u06CC \u0646\u0627\u0645\u0648\u0641\u0642 \u0628\u0648\u062F.");
      }
      if (activeGameId === id || playGameId === id) {
        currentSavedName = displayGameName(data.game.name, data.game.createdAt);
      }
      await loadSavedGames();
      showSavedMessage("\u0646\u0627\u0645 \u0628\u0627\u0632\u06CC \u0628\u0647\u0631\u0648\u0632\u0631\u0633\u0627\u0646\u06CC \u0634\u062F.");
    } catch (error) {
      showSavedMessage(
        "\u062A\u063A\u06CC\u06CC\u0631 \u0646\u0627\u0645 \u0628\u0627\u0632\u06CC \u0646\u0627\u0645\u0648\u0641\u0642 \u0628\u0648\u062F: ".concat(error instanceof Error ? error.message : error),
        true
      );
    }
  }
  btnSetFen == null ? void 0 : btnSetFen.addEventListener("click", openFenDialog);
  btnFenCancel == null ? void 0 : btnFenCancel.addEventListener("click", closeFenDialog);
  btnFenLoad == null ? void 0 : btnFenLoad.addEventListener("click", () => {
    void loadFenFromDialog();
  });
  fenModal == null ? void 0 : fenModal.addEventListener("click", (event) => {
    if (event.target === fenModal) closeFenDialog();
  });
  fenInput == null ? void 0 : fenInput.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      void loadFenFromDialog();
    }
  });
  el("btn-save-game").addEventListener("click", openSaveModal);
  btnSaveBoard.addEventListener("click", openSaveModal);
  el("btn-save-cancel").addEventListener("click", () => {
    saveModal.hidden = true;
  });
  el("btn-save-confirm").addEventListener("click", () => {
    void saveCurrentGame();
  });
  btnRenameConfirm.addEventListener("click", () => {
    void confirmRename();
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
    if (event.target === saveModal) saveModal.hidden = true;
  });
  savedList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    const id = button == null ? void 0 : button.dataset.id;
    if (!button || !id) return;
    if (button.dataset.action === "open") void openSavedGame(id);
    else if (button.dataset.action === "resume") void resumeSavedGame(id);
    else if (button.dataset.action === "rename") openRenameModal(id);
    else if (button.dataset.action === "export") void exportGame(id);
    else if (button.dataset.action === "delete") requestDelete(id);
  });
  pgnFile.addEventListener("change", () => {
    void importPgnFile();
  });
  el("btn-confirm-no").addEventListener("click", () => {
    confirmModal.hidden = true;
    pendingDeleteId = null;
  });
  el("btn-confirm-yes").addEventListener("click", () => {
    void confirmDelete();
  });
  confirmModal.addEventListener("click", (event) => {
    if (event.target === confirmModal) {
      confirmModal.hidden = true;
      pendingDeleteId = null;
    }
  });
  restoreSessionSnapshot();
  updateTimeControlUi();
  applyBoardSkin();
  applyBoardDisplay();
  applyLayoutMode(layoutMode, false);
  applyTheme(themeMode, false);
  gameAnalysisModeSelect.value = gameAnalysisMode;
  applyStaticLanguage(lang);
  syncDefaultNames();
  renderLangSwitch();
  applySideTab(activeSideTab);
  renderAll();
  initDiagnostics();
  startClockTicker();
  void loadSavedGames();
  void checkEngineStatus();
  void refreshWakeLockStatus();
  if (isPlayView()) {
    const snapshot = playGame == null ? void 0 : playGame.snapshot();
    if (snapshot && !snapshot.isGameOver && !clockWinner) {
      void startPlaySearch(
        playMode === "ai" && snapshot.turn !== playHumanColor
      );
    }
  } else {
    void requestAnalysis();
    if (activeGameId) void loadCachedGameAnalysis(activeGameId);
  }
  window.addEventListener("pagehide", () => persistSessionNow());
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) persistSessionNow();
  });
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      void navigator.serviceWorker.register("/sw.js").catch(() => {
      });
    });
  }
})();
/*! Bundled license information:

chess.js/dist/esm/chess.js:
  (**
   * @license
   * Copyright (c) 2025, Jeff Hlywa (jhlywa@gmail.com)
   * All rights reserved.
   *
   * Redistribution and use in source and binary forms, with or without
   * modification, are permitted provided that the following conditions are met:
   *
   * 1. Redistributions of source code must retain the above copyright notice,
   *    this list of conditions and the following disclaimer.
   * 2. Redistributions in binary form must reproduce the above copyright notice,
   *    this list of conditions and the following disclaimer in the documentation
   *    and/or other materials provided with the distribution.
   *
   * THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
   * AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
   * IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE
   * ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT OWNER OR CONTRIBUTORS BE
   * LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR
   * CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF
   * SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS
   * INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN
   * CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE)
   * ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE
   * POSSIBILITY OF SUCH DAMAGE.
   *)
*/
