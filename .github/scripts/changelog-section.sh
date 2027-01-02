#!/usr/bin/env bash
#
# Prints the CHANGELOG.md section of a released version, as the notes of its GitHub release.
#
# Usage: changelog-section.sh <version> [<changelog>]
#
# The version is plain x.y.z, without the leading "v". The changelog defaults to CHANGELOG.md in the current
# directory. The output is the section's text without its heading and without blank lines at either end, followed by
# a blank line and a "**Full changelog**" line with the link from the heading.
#
# The script fails, printing one "Error:" line and nothing on standard output, when the section isn't ready to be
# published:
#   - there is no "## [<version>](<url>) (...)" heading, or there is more than one;
#   - the heading's date isn't in the form "(YYYY-MM-DD UTC)", for example "(unreleased)";
#   - the section is empty;
#   - the section's intro (its first line) still says "In development on", the intro used while the release is in
#     progress;
#   - the section has a bare @name outside code spans, which would notify that account on the release page.

set -u

VERSION="${1:-}"
CHANGELOG="${2:-CHANGELOG.md}"
STATUS=0

if [ -z "$VERSION" ]; then
	echo "Usage: changelog-section.sh <version> [<changelog>]" >&2
	STATUS=2
elif [ ! -f "$CHANGELOG" ]; then
	echo "Error: $CHANGELOG does not exist" >&2
	STATUS=1
else
	VERSION_PATTERN="$(printf '%s' "$VERSION" | sed 's/[][\.^$*+?(){}|/]/\\&/g')"
	HEADINGS="$(grep -cE "^## \[$VERSION_PATTERN\]\(" "$CHANGELOG")"

	if [ "$HEADINGS" -eq 0 ]; then
		echo "Error: $CHANGELOG has no section for $VERSION" >&2
		STATUS=1
	elif [ "$HEADINGS" -gt 1 ]; then
		echo "Error: $CHANGELOG has $HEADINGS sections for $VERSION" >&2
		STATUS=1
	else
		HEADING="$(grep -E "^## \[$VERSION_PATTERN\]\(" "$CHANGELOG")"
		URL="$(printf '%s' "$HEADING" | sed -nE 's/^## \[[^]]*\]\(([^)]*)\).*$/\1/p')"
		DATE="$(printf '%s' "$HEADING" | sed -nE 's/^## \[[^]]*\]\([^)]*\) \((.*)\)$/\1/p')"

		# The section runs from the line after its heading to the next level-2 heading, without blank lines at
		# either end.
		BODY="$(awk -v heading="$HEADING" '
			$0 == heading { inside = 1; next }
			inside && /^## / { exit }
			inside { lines[++count] = $0 }
			END {
				first = 1
				while (first <= count && lines[first] ~ /^[[:space:]]*$/) { first++ }
				last = count
				while (last >= first && lines[last] ~ /^[[:space:]]*$/) { last-- }
				for (i = first; i <= last; i++) { print lines[i] }
			}
		' "$CHANGELOG")"

		# Code blocks and code spans are left out of the search for mentions; an e-mail address has a word
		# character before its "@" and doesn't count.
		MENTION="$(printf '%s\n' "$BODY" | awk '
			/^[[:space:]]*```/ { fenced = !fenced; next }
			fenced { next }
			{
				text = $0
				gsub(/`[^`]*`/, "", text)
				if (text ~ /(^|[^[:alnum:]_.+-])@[[:alnum:]]/) { print; exit }
			}
		')"

		if ! printf '%s' "$DATE" | grep -qE '^[0-9]{4}-[0-9]{2}-[0-9]{2} UTC$'; then
			echo "Error: the $VERSION section is not dated: its heading says \"($DATE)\", not \"(YYYY-MM-DD UTC)\"" >&2
			STATUS=1
		elif [ -z "$BODY" ]; then
			echo "Error: the $VERSION section is empty" >&2
			STATUS=1
		elif printf '%s\n' "$BODY" | head -n 1 | grep -q "In development on"; then
			echo "Error: the $VERSION section still says \"In development on\"; replace that intro with the release summary" >&2
			STATUS=1
		elif [ -n "$MENTION" ]; then
			echo "Error: the $VERSION section has a bare @mention outside code spans: $MENTION" >&2
			STATUS=1
		else
			printf '%s\n\n**Full changelog**: %s\n' "$BODY" "$URL"
		fi
	fi
fi

exit $STATUS
