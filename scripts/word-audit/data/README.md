# Word audit data

The audit runs offline. These files are vendored so a list change is checked
against the same data in every environment.

## Sources

- `cmudict.dict` is the CMU Pronouncing Dictionary from
  https://github.com/cmusphinx/cmudict at commit
  `74790861f652b15e4ac49015a90074ad62a27690`, SHA-256
  `81917843c7f44ce2b094ac63873c2c7a4cf802040792c455ba3ca406891c3d22`.
  The license is in `cmudict.LICENSE`.
- `ldnoobw/` is the List of Dirty, Naughty, Obscene, and Otherwise Bad Words
  from https://github.com/LDNOOBW/List-of-Dirty-Naughty-Obscene-and-Otherwise-Bad-Words
  at commit `5faf2ba42d7b1c0977169ec3611df25a3c08eb13`. The license is in
  `ldnoobw/LICENSE`.

The remaining files are project data. `names.txt` is the short list of names
and brands, `us-uk.txt` is the spelling pair list, `ambiguous.txt` is the soft
meaning list and `hard-spellings.txt` is the soft spelling list. Edit them
deliberately and keep the audit tests green.
