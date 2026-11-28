/**
 * Program IDL in camelCase format in order to be used in JS/TS.
 *
 * Note that this is only a type helper and is not the actual IDL. The original
 * IDL can be found at `target/idl/poolx.json`.
 */
export type Poolx = {
  "address": "DYhBUjcLnnwyMQYxPh9EjnXPQRg96yVdDeAw2db9CGEc",
  "metadata": {
    "name": "poolx",
    "version": "0.1.0",
    "spec": "0.1.0",
    "description": "PoolX: community-backed liquidity vaults for P2P merchants"
  },
  "instructions": [
    {
      "name": "createVault",
      "discriminator": [
        29,
        237,
        247,
        208,
        193,
        82,
        54,
        135
      ],
      "accounts": [
        {
          "name": "merchant",
          "writable": true,
          "signer": true
        },
        {
          "name": "config",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        },
        {
          "name": "profile",
          "docs": [
            "Only merchants the risk team has verified can open a vault."
          ],
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  109,
                  101,
                  114,
                  99,
                  104,
                  97,
                  110,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "merchant"
              }
            ]
          }
        },
        {
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "merchant"
              }
            ]
          }
        },
        {
          "name": "shareMint",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  104,
                  97,
                  114,
                  101,
                  115
                ]
              },
              {
                "kind": "account",
                "path": "vault"
              }
            ]
          }
        },
        {
          "name": "reserve",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  114,
                  101,
                  115,
                  101,
                  114,
                  118,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "vault"
              }
            ]
          }
        },
        {
          "name": "bondReserve",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  98,
                  111,
                  110,
                  100
                ]
              },
              {
                "kind": "account",
                "path": "vault"
              }
            ]
          }
        },
        {
          "name": "usdcMint"
        },
        {
          "name": "merchantUsdc",
          "docs": [
            "Pays the bond and becomes the vault's whitelisted payout account."
          ],
          "writable": true
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "name",
          "type": "string"
        },
        {
          "name": "operatorFeeBps",
          "type": "u16"
        },
        {
          "name": "termSecs",
          "type": "i64"
        },
        {
          "name": "bondAmount",
          "type": "u64"
        }
      ]
    },
    {
      "name": "deposit",
      "discriminator": [
        242,
        35,
        198,
        137,
        82,
        225,
        242,
        182
      ],
      "accounts": [
        {
          "name": "backer",
          "writable": true,
          "signer": true
        },
        {
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "vault.merchant",
                "account": "vault"
              }
            ]
          }
        },
        {
          "name": "shareMint",
          "writable": true,
          "relations": [
            "vault"
          ]
        },
        {
          "name": "reserve",
          "writable": true,
          "relations": [
            "vault"
          ]
        },
        {
          "name": "backerUsdc",
          "writable": true
        },
        {
          "name": "backerShares",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "backer"
              },
              {
                "kind": "const",
                "value": [
                  6,
                  221,
                  246,
                  225,
                  215,
                  101,
                  161,
                  147,
                  217,
                  203,
                  225,
                  70,
                  206,
                  235,
                  121,
                  172,
                  28,
                  180,
                  133,
                  237,
                  95,
                  91,
                  55,
                  145,
                  58,
                  140,
                  245,
                  133,
                  126,
                  255,
                  0,
                  169
                ]
              },
              {
                "kind": "account",
                "path": "shareMint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "position",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  111,
                  115,
                  105,
                  116,
                  105,
                  111,
                  110
                ]
              },
              {
                "kind": "account",
                "path": "vault"
              },
              {
                "kind": "account",
                "path": "backer"
              }
            ]
          }
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        },
        {
          "name": "associatedTokenProgram",
          "address": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "amount",
          "type": "u64"
        }
      ]
    },
    {
      "name": "draw",
      "discriminator": [
        61,
        40,
        62,
        184,
        31,
        176,
        24,
        130
      ],
      "accounts": [
        {
          "name": "merchant",
          "writable": true,
          "signer": true,
          "relations": [
            "vault"
          ]
        },
        {
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "merchant"
              }
            ]
          }
        },
        {
          "name": "profile",
          "docs": [
            "A merchant whose verification was pulled (or who edited their details and is back in",
            "review) cannot take new capital."
          ],
          "relations": [
            "vault"
          ]
        },
        {
          "name": "draw",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  100,
                  114,
                  97,
                  119
                ]
              },
              {
                "kind": "account",
                "path": "vault"
              },
              {
                "kind": "account",
                "path": "vault.drawCount",
                "account": "vault"
              }
            ]
          }
        },
        {
          "name": "reserve",
          "writable": true,
          "relations": [
            "vault"
          ]
        },
        {
          "name": "payout",
          "docs": [
            "Must be the vault's whitelisted payout account; funds can go nowhere else."
          ],
          "writable": true
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "amount",
          "type": "u64"
        }
      ]
    },
    {
      "name": "faucet",
      "discriminator": [
        0,
        98,
        59,
        30,
        144,
        142,
        113,
        12
      ],
      "accounts": [
        {
          "name": "user",
          "writable": true,
          "signer": true
        },
        {
          "name": "config",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        },
        {
          "name": "usdcMint",
          "writable": true
        },
        {
          "name": "userUsdc",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "user"
              },
              {
                "kind": "const",
                "value": [
                  6,
                  221,
                  246,
                  225,
                  215,
                  101,
                  161,
                  147,
                  217,
                  203,
                  225,
                  70,
                  206,
                  235,
                  121,
                  172,
                  28,
                  180,
                  133,
                  237,
                  95,
                  91,
                  55,
                  145,
                  58,
                  140,
                  245,
                  133,
                  126,
                  255,
                  0,
                  169
                ]
              },
              {
                "kind": "account",
                "path": "usdcMint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        },
        {
          "name": "associatedTokenProgram",
          "address": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "amount",
          "type": "u64"
        }
      ]
    },
    {
      "name": "initializeConfig",
      "discriminator": [
        208,
        127,
        21,
        1,
        194,
        190,
        196,
        70
      ],
      "accounts": [
        {
          "name": "admin",
          "writable": true,
          "signer": true
        },
        {
          "name": "config",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        },
        {
          "name": "usdcMint",
          "docs": [
            "Devnet stand-in for USDC, minted by the program's faucet."
          ],
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  116,
                  101,
                  115,
                  116,
                  95,
                  117,
                  115,
                  100,
                  99
                ]
              }
            ]
          }
        },
        {
          "name": "treasury",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  116,
                  114,
                  101,
                  97,
                  115,
                  117,
                  114,
                  121
                ]
              }
            ]
          }
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "protocolFeeBps",
          "type": "u16"
        },
        {
          "name": "graceSecs",
          "type": "i64"
        }
      ]
    },
    {
      "name": "liquidate",
      "discriminator": [
        223,
        179,
        226,
        125,
        48,
        46,
        39,
        74
      ],
      "accounts": [
        {
          "name": "keeper",
          "signer": true
        },
        {
          "name": "config",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        },
        {
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "vault.merchant",
                "account": "vault"
              }
            ]
          },
          "relations": [
            "draw"
          ]
        },
        {
          "name": "draw",
          "writable": true
        },
        {
          "name": "shareMint",
          "relations": [
            "vault"
          ]
        },
        {
          "name": "reserve",
          "writable": true,
          "relations": [
            "vault"
          ]
        },
        {
          "name": "bondReserve",
          "writable": true,
          "relations": [
            "vault"
          ]
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        }
      ],
      "args": []
    },
    {
      "name": "registerMerchant",
      "discriminator": [
        238,
        245,
        77,
        132,
        161,
        88,
        216,
        248
      ],
      "accounts": [
        {
          "name": "authority",
          "writable": true,
          "signer": true
        },
        {
          "name": "profile",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  109,
                  101,
                  114,
                  99,
                  104,
                  97,
                  110,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "authority"
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "details",
          "type": {
            "defined": {
              "name": "merchantDetails"
            }
          }
        }
      ]
    },
    {
      "name": "repay",
      "discriminator": [
        234,
        103,
        67,
        82,
        208,
        234,
        219,
        166
      ],
      "accounts": [
        {
          "name": "merchant",
          "signer": true,
          "relations": [
            "vault"
          ]
        },
        {
          "name": "config",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        },
        {
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "merchant"
              }
            ]
          },
          "relations": [
            "draw"
          ]
        },
        {
          "name": "draw",
          "writable": true
        },
        {
          "name": "shareMint",
          "relations": [
            "vault"
          ]
        },
        {
          "name": "reserve",
          "writable": true,
          "relations": [
            "vault"
          ]
        },
        {
          "name": "treasury",
          "writable": true,
          "relations": [
            "config"
          ]
        },
        {
          "name": "merchantUsdc",
          "writable": true
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        }
      ],
      "args": [
        {
          "name": "grossReturned",
          "type": "u64"
        },
        {
          "name": "report",
          "type": {
            "defined": {
              "name": "tradeReport"
            }
          }
        }
      ]
    },
    {
      "name": "reviewMerchant",
      "discriminator": [
        119,
        123,
        83,
        89,
        25,
        82,
        40,
        193
      ],
      "accounts": [
        {
          "name": "admin",
          "signer": true,
          "relations": [
            "config"
          ]
        },
        {
          "name": "config",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        },
        {
          "name": "profile",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  109,
                  101,
                  114,
                  99,
                  104,
                  97,
                  110,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "profile.authority",
                "account": "merchantProfile"
              }
            ]
          }
        }
      ],
      "args": [
        {
          "name": "status",
          "type": {
            "defined": {
              "name": "merchantStatus"
            }
          }
        },
        {
          "name": "note",
          "type": "string"
        }
      ]
    },
    {
      "name": "setAdmin",
      "discriminator": [
        251,
        163,
        0,
        52,
        91,
        194,
        187,
        92
      ],
      "accounts": [
        {
          "name": "admin",
          "signer": true,
          "relations": [
            "config"
          ]
        },
        {
          "name": "config",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        }
      ],
      "args": [
        {
          "name": "newAdmin",
          "type": "pubkey"
        }
      ]
    },
    {
      "name": "setFaucet",
      "discriminator": [
        110,
        147,
        52,
        162,
        74,
        131,
        225,
        39
      ],
      "accounts": [
        {
          "name": "admin",
          "signer": true,
          "relations": [
            "config"
          ]
        },
        {
          "name": "config",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        }
      ],
      "args": [
        {
          "name": "enabled",
          "type": "bool"
        }
      ]
    },
    {
      "name": "setVaultStatus",
      "discriminator": [
        162,
        197,
        12,
        243,
        182,
        89,
        162,
        242
      ],
      "accounts": [
        {
          "name": "admin",
          "signer": true,
          "relations": [
            "config"
          ]
        },
        {
          "name": "config",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        },
        {
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "vault.merchant",
                "account": "vault"
              }
            ]
          }
        }
      ],
      "args": [
        {
          "name": "status",
          "type": {
            "defined": {
              "name": "vaultStatus"
            }
          }
        }
      ]
    },
    {
      "name": "topUpBond",
      "discriminator": [
        110,
        37,
        8,
        119,
        210,
        231,
        202,
        197
      ],
      "accounts": [
        {
          "name": "merchant",
          "signer": true,
          "relations": [
            "vault"
          ]
        },
        {
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "merchant"
              }
            ]
          }
        },
        {
          "name": "bondReserve",
          "writable": true,
          "relations": [
            "vault"
          ]
        },
        {
          "name": "merchantUsdc",
          "writable": true
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        }
      ],
      "args": [
        {
          "name": "amount",
          "type": "u64"
        }
      ]
    },
    {
      "name": "updateMerchant",
      "discriminator": [
        192,
        114,
        143,
        220,
        199,
        50,
        234,
        165
      ],
      "accounts": [
        {
          "name": "authority",
          "signer": true,
          "relations": [
            "profile"
          ]
        },
        {
          "name": "profile",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  109,
                  101,
                  114,
                  99,
                  104,
                  97,
                  110,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "authority"
              }
            ]
          }
        }
      ],
      "args": [
        {
          "name": "details",
          "type": {
            "defined": {
              "name": "merchantDetails"
            }
          }
        }
      ]
    },
    {
      "name": "withdraw",
      "discriminator": [
        183,
        18,
        70,
        156,
        148,
        109,
        161,
        34
      ],
      "accounts": [
        {
          "name": "backer",
          "writable": true,
          "signer": true
        },
        {
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "vault.merchant",
                "account": "vault"
              }
            ]
          }
        },
        {
          "name": "shareMint",
          "writable": true,
          "relations": [
            "vault"
          ]
        },
        {
          "name": "reserve",
          "writable": true,
          "relations": [
            "vault"
          ]
        },
        {
          "name": "backerUsdc",
          "writable": true
        },
        {
          "name": "backerShares",
          "writable": true
        },
        {
          "name": "position",
          "docs": [
            "Created here too, for shares that arrived by transfer rather than deposit."
          ],
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  111,
                  115,
                  105,
                  116,
                  105,
                  111,
                  110
                ]
              },
              {
                "kind": "account",
                "path": "vault"
              },
              {
                "kind": "account",
                "path": "backer"
              }
            ]
          }
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "shares",
          "type": "u64"
        }
      ]
    }
  ],
  "accounts": [
    {
      "name": "config",
      "discriminator": [
        155,
        12,
        170,
        224,
        30,
        250,
        204,
        130
      ]
    },
    {
      "name": "draw",
      "discriminator": [
        225,
        131,
        41,
        222,
        122,
        20,
        146,
        202
      ]
    },
    {
      "name": "merchantProfile",
      "discriminator": [
        214,
        174,
        80,
        227,
        36,
        117,
        206,
        75
      ]
    },
    {
      "name": "position",
      "discriminator": [
        170,
        188,
        143,
        228,
        122,
        64,
        247,
        208
      ]
    },
    {
      "name": "vault",
      "discriminator": [
        211,
        8,
        232,
        43,
        2,
        152,
        117,
        119
      ]
    }
  ],
  "events": [
    {
      "name": "bondToppedUp",
      "discriminator": [
        182,
        139,
        47,
        228,
        13,
        187,
        220,
        146
      ]
    },
    {
      "name": "deposited",
      "discriminator": [
        111,
        141,
        26,
        45,
        161,
        35,
        100,
        57
      ]
    },
    {
      "name": "drawn",
      "discriminator": [
        87,
        120,
        94,
        189,
        167,
        148,
        44,
        221
      ]
    },
    {
      "name": "liquidated",
      "discriminator": [
        231,
        57,
        55,
        75,
        0,
        170,
        246,
        68
      ]
    },
    {
      "name": "merchantReviewed",
      "discriminator": [
        247,
        236,
        213,
        219,
        58,
        219,
        97,
        182
      ]
    },
    {
      "name": "merchantSubmitted",
      "discriminator": [
        174,
        97,
        254,
        3,
        217,
        82,
        137,
        206
      ]
    },
    {
      "name": "repaid",
      "discriminator": [
        38,
        248,
        231,
        7,
        150,
        164,
        172,
        23
      ]
    },
    {
      "name": "statusChanged",
      "discriminator": [
        146,
        235,
        222,
        125,
        145,
        246,
        34,
        240
      ]
    },
    {
      "name": "vaultCreated",
      "discriminator": [
        117,
        25,
        120,
        254,
        75,
        236,
        78,
        115
      ]
    },
    {
      "name": "withdrawn",
      "discriminator": [
        20,
        89,
        223,
        198,
        194,
        124,
        219,
        13
      ]
    }
  ],
  "errors": [
    {
      "code": 6000,
      "name": "mathOverflow",
      "msg": "Arithmetic overflow"
    },
    {
      "code": 6001,
      "name": "zeroAmount",
      "msg": "Amount must be greater than zero"
    },
    {
      "code": 6002,
      "name": "feeTooHigh",
      "msg": "Fee is above the allowed maximum"
    },
    {
      "code": 6003,
      "name": "invalidTerm",
      "msg": "Term is outside the allowed range"
    },
    {
      "code": 6004,
      "name": "invalidGrace",
      "msg": "Grace period is outside the allowed range"
    },
    {
      "code": 6005,
      "name": "invalidName",
      "msg": "Vault name must be 1-32 bytes"
    },
    {
      "code": 6006,
      "name": "bondTooSmall",
      "msg": "Bond is below the minimum"
    },
    {
      "code": 6007,
      "name": "vaultNotActive",
      "msg": "Vault is not active"
    },
    {
      "code": 6008,
      "name": "vaultDefaulted",
      "msg": "Vault has defaulted"
    },
    {
      "code": 6009,
      "name": "depositTooSmall",
      "msg": "Deposit too small to mint any shares"
    },
    {
      "code": 6010,
      "name": "insufficientIdle",
      "msg": "Not enough idle funds in the vault for this request"
    },
    {
      "code": 6011,
      "name": "drawAlreadyOpen",
      "msg": "Merchant already has an open draw"
    },
    {
      "code": 6012,
      "name": "aboveCreditLimit",
      "msg": "Draw is above the merchant's credit limit"
    },
    {
      "code": 6013,
      "name": "drawNotOpen",
      "msg": "Draw is not open"
    },
    {
      "code": 6014,
      "name": "repayBelowPrincipal",
      "msg": "Repayment must cover at least the principal"
    },
    {
      "code": 6015,
      "name": "notYetLiquidatable",
      "msg": "Draw is not past its due date plus grace period"
    },
    {
      "code": 6016,
      "name": "payoutMismatch",
      "msg": "Payout account does not match the vault's whitelisted account"
    },
    {
      "code": 6017,
      "name": "faucetDisabled",
      "msg": "Faucet is disabled"
    },
    {
      "code": 6018,
      "name": "faucetCapExceeded",
      "msg": "Faucet amount is above the per-call cap"
    },
    {
      "code": 6019,
      "name": "invalidStatus",
      "msg": "Status can only be set to Active or Frozen"
    },
    {
      "code": 6020,
      "name": "unauthorized",
      "msg": "Only the protocol admin can do this"
    },
    {
      "code": 6021,
      "name": "invalidProfile",
      "msg": "Merchant details are missing or too long"
    },
    {
      "code": 6022,
      "name": "invalidCountry",
      "msg": "Country must be a two-letter code like NG"
    },
    {
      "code": 6023,
      "name": "merchantNotVerified",
      "msg": "Merchant profile is not verified"
    },
    {
      "code": 6024,
      "name": "merchantSuspended",
      "msg": "Merchant profile is suspended"
    },
    {
      "code": 6025,
      "name": "invalidReview",
      "msg": "A review must set Verified, Rejected or Suspended"
    },
    {
      "code": 6026,
      "name": "noteTooLong",
      "msg": "Review note is too long"
    },
    {
      "code": 6027,
      "name": "noTradesReported",
      "msg": "A profitable cycle must report at least one trade"
    }
  ],
  "types": [
    {
      "name": "bondToppedUp",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "vault",
            "type": "pubkey"
          },
          {
            "name": "amount",
            "type": "u64"
          },
          {
            "name": "newBond",
            "type": "u64"
          }
        ]
      }
    },
    {
      "name": "config",
      "docs": [
        "Protocol-wide settings. Admin is a single key on devnet; a Squads multisig in production."
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "admin",
            "type": "pubkey"
          },
          {
            "name": "usdcMint",
            "docs": [
              "The stablecoin vaults accept. On devnet this is the program's own test USDC mint."
            ],
            "type": "pubkey"
          },
          {
            "name": "treasury",
            "docs": [
              "Collects the protocol's cut of profit (seeds the insurance fund later)."
            ],
            "type": "pubkey"
          },
          {
            "name": "protocolFeeBps",
            "type": "u16"
          },
          {
            "name": "graceSecs",
            "docs": [
              "Time after a draw's due date before anyone may liquidate the bond."
            ],
            "type": "i64"
          },
          {
            "name": "faucetEnabled",
            "type": "bool"
          },
          {
            "name": "vaultCount",
            "type": "u64"
          },
          {
            "name": "bump",
            "type": "u8"
          },
          {
            "name": "mintBump",
            "type": "u8"
          },
          {
            "name": "treasuryBump",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "deposited",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "vault",
            "type": "pubkey"
          },
          {
            "name": "backer",
            "type": "pubkey"
          },
          {
            "name": "amount",
            "type": "u64"
          },
          {
            "name": "shares",
            "type": "u64"
          },
          {
            "name": "navAfter",
            "type": "u64"
          },
          {
            "name": "supplyAfter",
            "type": "u64"
          }
        ]
      }
    },
    {
      "name": "draw",
      "docs": [
        "One working-capital cycle: the merchant takes principal and must return it by `due_at`."
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "vault",
            "type": "pubkey"
          },
          {
            "name": "index",
            "type": "u64"
          },
          {
            "name": "principal",
            "type": "u64"
          },
          {
            "name": "drawnAt",
            "type": "i64"
          },
          {
            "name": "dueAt",
            "type": "i64"
          },
          {
            "name": "closedAt",
            "type": "i64"
          },
          {
            "name": "returned",
            "docs": [
              "Gross amount the merchant reported returning (principal + gross profit)."
            ],
            "type": "u64"
          },
          {
            "name": "grossProfit",
            "type": "u64"
          },
          {
            "name": "trades",
            "docs": [
              "The merchant's report of what the capital did this cycle: completed P2P trades and",
              "USDC volume traded. Self-reported today; exchange attestations confirm it later."
            ],
            "type": "u32"
          },
          {
            "name": "volume",
            "type": "u64"
          },
          {
            "name": "recovered",
            "docs": [
              "Bond recovered on liquidation."
            ],
            "type": "u64"
          },
          {
            "name": "priceAfter",
            "docs": [
              "Share price right after this draw closed, scaled by PRICE_SCALE. Gives the app a price",
              "history straight from accounts, with no transaction-log scraping."
            ],
            "type": "u64"
          },
          {
            "name": "status",
            "type": {
              "defined": {
                "name": "drawStatus"
              }
            }
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "drawStatus",
      "type": {
        "kind": "enum",
        "variants": [
          {
            "name": "open"
          },
          {
            "name": "repaid"
          },
          {
            "name": "repaidLate"
          },
          {
            "name": "defaulted"
          }
        ]
      }
    },
    {
      "name": "drawn",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "vault",
            "type": "pubkey"
          },
          {
            "name": "index",
            "type": "u64"
          },
          {
            "name": "amount",
            "type": "u64"
          },
          {
            "name": "dueAt",
            "type": "i64"
          }
        ]
      }
    },
    {
      "name": "liquidated",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "vault",
            "type": "pubkey"
          },
          {
            "name": "index",
            "type": "u64"
          },
          {
            "name": "outstanding",
            "type": "u64"
          },
          {
            "name": "recovered",
            "type": "u64"
          },
          {
            "name": "loss",
            "type": "u64"
          },
          {
            "name": "navAfter",
            "type": "u64"
          },
          {
            "name": "supply",
            "type": "u64"
          }
        ]
      }
    },
    {
      "name": "merchantDetails",
      "docs": [
        "Fields a merchant submits when registering or updating their profile."
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "displayName",
            "type": "string"
          },
          {
            "name": "exchange",
            "type": "string"
          },
          {
            "name": "exchangeHandle",
            "type": "string"
          },
          {
            "name": "country",
            "type": "string"
          },
          {
            "name": "monthlyVolume",
            "type": "u64"
          },
          {
            "name": "yearsTrading",
            "type": "u8"
          },
          {
            "name": "docsHash",
            "type": {
              "array": [
                "u8",
                32
              ]
            }
          }
        ]
      }
    },
    {
      "name": "merchantProfile",
      "docs": [
        "Who a merchant is and whether PoolX has checked them. Identity documents are reviewed",
        "off-chain; only their SHA-256 fingerprint is stored here, so nothing personal is on-chain."
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "authority",
            "type": "pubkey"
          },
          {
            "name": "displayName",
            "type": "string"
          },
          {
            "name": "exchange",
            "docs": [
              "Where they trade, e.g. \"Bybit\" or \"OKX\"."
            ],
            "type": "string"
          },
          {
            "name": "exchangeHandle",
            "docs": [
              "Their public merchant name or ID on that exchange."
            ],
            "type": "string"
          },
          {
            "name": "country",
            "docs": [
              "ISO 3166 two-letter country code."
            ],
            "type": "string"
          },
          {
            "name": "monthlyVolume",
            "docs": [
              "Self-declared P2P volume per month, USDC base units. Checked during review."
            ],
            "type": "u64"
          },
          {
            "name": "yearsTrading",
            "type": "u8"
          },
          {
            "name": "docsHash",
            "docs": [
              "SHA-256 of the verification documents the merchant submitted off-chain."
            ],
            "type": {
              "array": [
                "u8",
                32
              ]
            }
          },
          {
            "name": "status",
            "type": {
              "defined": {
                "name": "merchantStatus"
              }
            }
          },
          {
            "name": "submittedAt",
            "type": "i64"
          },
          {
            "name": "reviewedAt",
            "type": "i64"
          },
          {
            "name": "reviewer",
            "type": "pubkey"
          },
          {
            "name": "reviewNote",
            "docs": [
              "Reviewer's reason, shown to the merchant (e.g. why a profile was rejected)."
            ],
            "type": "string"
          },
          {
            "name": "vault",
            "docs": [
              "The merchant's vault once opened; default until then."
            ],
            "type": "pubkey"
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "merchantReviewed",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "profile",
            "type": "pubkey"
          },
          {
            "name": "status",
            "type": {
              "defined": {
                "name": "merchantStatus"
              }
            }
          },
          {
            "name": "reviewer",
            "type": "pubkey"
          }
        ]
      }
    },
    {
      "name": "merchantStatus",
      "type": {
        "kind": "enum",
        "variants": [
          {
            "name": "pending"
          },
          {
            "name": "verified"
          },
          {
            "name": "rejected"
          },
          {
            "name": "suspended"
          }
        ]
      }
    },
    {
      "name": "merchantSubmitted",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "profile",
            "type": "pubkey"
          },
          {
            "name": "authority",
            "type": "pubkey"
          },
          {
            "name": "resubmission",
            "type": "bool"
          }
        ]
      }
    },
    {
      "name": "position",
      "docs": [
        "One backer's running totals in one vault, so earnings can be shown from on-chain state."
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "vault",
            "type": "pubkey"
          },
          {
            "name": "backer",
            "type": "pubkey"
          },
          {
            "name": "deposited",
            "type": "u64"
          },
          {
            "name": "withdrawn",
            "type": "u64"
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "repaid",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "vault",
            "type": "pubkey"
          },
          {
            "name": "index",
            "type": "u64"
          },
          {
            "name": "principal",
            "type": "u64"
          },
          {
            "name": "grossProfit",
            "type": "u64"
          },
          {
            "name": "backerProfit",
            "type": "u64"
          },
          {
            "name": "operatorFee",
            "type": "u64"
          },
          {
            "name": "protocolFee",
            "type": "u64"
          },
          {
            "name": "trades",
            "type": "u32"
          },
          {
            "name": "volume",
            "type": "u64"
          },
          {
            "name": "onTime",
            "type": "bool"
          },
          {
            "name": "newTier",
            "type": "u8"
          },
          {
            "name": "navAfter",
            "type": "u64"
          },
          {
            "name": "supply",
            "type": "u64"
          }
        ]
      }
    },
    {
      "name": "statusChanged",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "vault",
            "type": "pubkey"
          },
          {
            "name": "status",
            "type": {
              "defined": {
                "name": "vaultStatus"
              }
            }
          }
        ]
      }
    },
    {
      "name": "tradeReport",
      "docs": [
        "What the merchant reports about a cycle when repaying."
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "trades",
            "type": "u32"
          },
          {
            "name": "volume",
            "type": "u64"
          }
        ]
      }
    },
    {
      "name": "vault",
      "docs": [
        "One merchant's liquidity vault. Backers hold its share token; the merchant's bond sits",
        "in a separate account that can never be drawn."
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "merchant",
            "type": "pubkey"
          },
          {
            "name": "profile",
            "docs": [
              "The merchant's verified profile. Draws stop if it loses its verification."
            ],
            "type": "pubkey"
          },
          {
            "name": "name",
            "type": "string"
          },
          {
            "name": "payout",
            "docs": [
              "The only token account draws can be sent to (the merchant's exchange deposit route)."
            ],
            "type": "pubkey"
          },
          {
            "name": "shareMint",
            "type": "pubkey"
          },
          {
            "name": "reserve",
            "type": "pubkey"
          },
          {
            "name": "bondReserve",
            "type": "pubkey"
          },
          {
            "name": "bondAmount",
            "type": "u64"
          },
          {
            "name": "operatorFeeBps",
            "docs": [
              "Merchant's cut of gross profit for running the trades."
            ],
            "type": "u16"
          },
          {
            "name": "termSecs",
            "type": "i64"
          },
          {
            "name": "tier",
            "type": "u8"
          },
          {
            "name": "status",
            "type": {
              "defined": {
                "name": "vaultStatus"
              }
            }
          },
          {
            "name": "outstandingPrincipal",
            "docs": [
              "Principal currently out with the merchant. Counted at par in NAV."
            ],
            "type": "u64"
          },
          {
            "name": "openDraw",
            "type": "bool"
          },
          {
            "name": "drawCount",
            "type": "u64"
          },
          {
            "name": "totalDrawn",
            "type": "u64"
          },
          {
            "name": "totalBackerProfit",
            "type": "u64"
          },
          {
            "name": "totalOperatorFees",
            "type": "u64"
          },
          {
            "name": "totalProtocolFees",
            "type": "u64"
          },
          {
            "name": "totalLosses",
            "type": "u64"
          },
          {
            "name": "totalTrades",
            "docs": [
              "Trading activity the merchant reported across all repaid cycles."
            ],
            "type": "u64"
          },
          {
            "name": "totalVolume",
            "type": "u64"
          },
          {
            "name": "cyclesCompleted",
            "type": "u32"
          },
          {
            "name": "onTimeCycles",
            "type": "u32"
          },
          {
            "name": "lateCycles",
            "type": "u32"
          },
          {
            "name": "defaults",
            "type": "u32"
          },
          {
            "name": "onTimeStreak",
            "type": "u32"
          },
          {
            "name": "createdAt",
            "type": "i64"
          },
          {
            "name": "bump",
            "type": "u8"
          },
          {
            "name": "sharesBump",
            "type": "u8"
          },
          {
            "name": "reserveBump",
            "type": "u8"
          },
          {
            "name": "bondBump",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "vaultCreated",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "vault",
            "type": "pubkey"
          },
          {
            "name": "merchant",
            "type": "pubkey"
          },
          {
            "name": "name",
            "type": "string"
          },
          {
            "name": "bond",
            "type": "u64"
          },
          {
            "name": "operatorFeeBps",
            "type": "u16"
          },
          {
            "name": "termSecs",
            "type": "i64"
          }
        ]
      }
    },
    {
      "name": "vaultStatus",
      "type": {
        "kind": "enum",
        "variants": [
          {
            "name": "active"
          },
          {
            "name": "frozen"
          },
          {
            "name": "defaulted"
          }
        ]
      }
    },
    {
      "name": "withdrawn",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "vault",
            "type": "pubkey"
          },
          {
            "name": "backer",
            "type": "pubkey"
          },
          {
            "name": "amount",
            "type": "u64"
          },
          {
            "name": "shares",
            "type": "u64"
          },
          {
            "name": "navAfter",
            "type": "u64"
          },
          {
            "name": "supplyAfter",
            "type": "u64"
          }
        ]
      }
    }
  ],
  "constants": [
    {
      "name": "bondSeed",
      "type": "bytes",
      "value": "[98, 111, 110, 100]"
    },
    {
      "name": "configSeed",
      "type": "bytes",
      "value": "[99, 111, 110, 102, 105, 103]"
    },
    {
      "name": "drawSeed",
      "type": "bytes",
      "value": "[100, 114, 97, 119]"
    },
    {
      "name": "merchantSeed",
      "type": "bytes",
      "value": "[109, 101, 114, 99, 104, 97, 110, 116]"
    },
    {
      "name": "positionSeed",
      "type": "bytes",
      "value": "[112, 111, 115, 105, 116, 105, 111, 110]"
    },
    {
      "name": "reserveSeed",
      "type": "bytes",
      "value": "[114, 101, 115, 101, 114, 118, 101]"
    },
    {
      "name": "sharesSeed",
      "type": "bytes",
      "value": "[115, 104, 97, 114, 101, 115]"
    },
    {
      "name": "testUsdcSeed",
      "type": "bytes",
      "value": "[116, 101, 115, 116, 95, 117, 115, 100, 99]"
    },
    {
      "name": "treasurySeed",
      "type": "bytes",
      "value": "[116, 114, 101, 97, 115, 117, 114, 121]"
    },
    {
      "name": "vaultSeed",
      "type": "bytes",
      "value": "[118, 97, 117, 108, 116]"
    }
  ]
};
