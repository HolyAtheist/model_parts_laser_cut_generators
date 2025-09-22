//laser cut 45 degree angled t-beam support for model building
//
// v0 by t b mosich
//
// jscad v2 script for generating 45 degree angled t-beam support struts for laser cutting
// example script; work in progress; code is not exemplary
// 


const { cuboid, cylinder } = require('@jscad/modeling').primitives
    const { rotate, translate, scale } = require('@jscad/modeling').transforms
    const { project } = require('@jscad/modeling').extrusions
    const { degToRad } = require('@jscad/modeling').utils
    const { subtract, union } = require('@jscad/modeling').booleans
    const { colorize, hslToRgb, colorNameToRgb, hexToRgb, hsvToRgb } = require('@jscad/modeling').colors

    // -------------------------------------------------------
    // Peg generator (fixed count n, evenly spaced along length)
    // -------------------------------------------------------
function makePegsFixedCount(length, height, n, kerf) {
    const pegs = []
    const spacing = length / (n + 1) // divide into equal intervals
        for (let i = 1; i <= n; i++) {
            let peg = cuboid({
                size: [height + kerf, height, height]
            })
                peg = translate([-i * spacing, -height / 2, 0], peg)
                pegs.push(peg)
        }
        return pegs
}

// -------------------------------------------------------
// Main
// -------------------------------------------------------

function main(params) {
    let model_view = Number(params.model_view || 1)

        // Parameters (modifiable from UI)
        let length = params.length || 50
        let width = params.width || 10
        let height = params.height || 3
        let numpegs = params.numpegs || 3
        let kerf = params.kerf || 0.1
        width = Math.min(width, length / 2);
    let rivet_radius = params.rivet_radius || 0.5;
    let include_rivets = params.include_rivets || true;

    // ----------------------
    // Base angled strut
    // ----------------------
    let basestrut = cuboid({
        size: [length, width, height]
    })
        basestrut = translate([-length / 2, width / 2, 0], basestrut)

        // ----------------------
        // Cutting cubes (45° ends)
        // ----------------------
        let cutCube = cuboid({
            size: [width * 2, width * 2, height + 2]
        })

        let cut1 = translate([width, width, 0], cutCube)
        cut1 = rotate([0, 0, degToRad(45)], cut1)

        let cut2 = translate([-length, 0, 0], cut1)

        let interimShape = subtract(basestrut, cut1, cut2)

        // ----------------------
        // Pegs
        // ----------------------
        const pegsArr = [{
                size: [height, height, height],
                translate: [height / 2, (width / 2) * Math.sqrt(2), 0],
                rotate: 45
            }, {
                size: [height, height + kerf, height],
                translate: [height / 2 - height, (width / 2) * Math.sqrt(2), 0],
                rotate: -45
            }, {
                size: [height, height + kerf, height],
                translate: [height / 2, (width / 2) * Math.sqrt(2), 0],
                rotate: 0
            } // peg1
        ];

    let [peg0, peg2, peg1] = pegsArr.map(p => {
        let peg = cuboid({
            size: p.size
        });
        peg = translate(p.translate, peg);
        if (p.rotate !== 0)
            peg = rotate([0, 0, degToRad(p.rotate)], peg);
        return peg;
    });

    // ----------------------
    // Interim strut shape
    // ----------------------
    interimShape = translate([length, 0, 0], interimShape);
    interimShape = union(interimShape, peg2);
    interimShape = translate([-length, 0, 0], [interimShape, peg2]);

    // ----------------------
    // T-plate (with peg cutouts)
    // ----------------------
    let tplate = cuboid({
        size: [length, width, height]
    });
    tplate = translate([-length / 2, 0, height / 2], tplate);
    tplate = rotate([degToRad(90), 0, 0], tplate);

    let pegsForTplate = makePegsFixedCount(length, height, numpegs, 0);
    tplate = subtract(tplate, pegsForTplate);

    let tplate2 = rotate([0, 0, degToRad(-45)], tplate);
    tplate2 = colorize(colorNameToRgb('lightblue'), tplate2);

    // ----------------------
    // Baseplate(s)
    // ----------------------
    let pegsForBaseplate = makePegsFixedCount(length, height, numpegs, kerf);
    interimShape = union(pegsForBaseplate, interimShape);
    interimShape = rotate([0, 0, degToRad(-45)], [interimShape, peg0]);

    let baseplate = cuboid({
        size: [width * 2, width * 2, height]
    })

        if (include_rivets === true) {
            const rivetPositions = [
                [width / 1.5, width / 1.5, 0],
                [-width / 1.5, -width / 1.5, 0],
                [width / 1.5, -width / 1.5, 0],
                [-width / 1.5, width / 1.5, 0]
            ];

            let rivets = rivetPositions.map(pos => {
                let r = cylinder({
                    height: height,
                    radius: rivet_radius
                });
                return translate(pos, r);
            });

            baseplate = subtract(baseplate, ...rivets);
        }

        baseplate = rotate([0, degToRad(90), 0], baseplate);
    baseplate = translate([height / 2, (width / 2) * Math.sqrt(2), 0], baseplate);
    baseplate = subtract(baseplate, interimShape);
    baseplate = colorize(colorNameToRgb('teal'), baseplate);

    // ----------------------
    // Add peg1(with kerf) to interim
    // ----------------------
    interimShape = union(interimShape, peg1);

    // ----------------------
    // Output depending on view
    // ----------------------
    if (model_view === 1) {
        return [tplate2, baseplate, interimShape]
    } else if (model_view === 2) {
        baseplate = rotate([0, degToRad(90), 0], baseplate)
            baseplate = translate([15, height, 0], baseplate)
            let baseplate2 = translate([0, width * 2 + 5, 0], baseplate)

            interimShape = rotate([0, 0, degToRad(-45)], interimShape)
            interimShape = translate([width * 3 + 15, 0, 0], interimShape)

            tplate = rotate([degToRad(-90), 0, degToRad(-90)], tplate)
            tplate = translate([width * 2 + 15, 0, 0], tplate)

            return project({}, interimShape, baseplate, baseplate2, tplate)
    }
}

// -------------------------------------------------------
// Parameters for UI
// -------------------------------------------------------
function getParameterDefinitions() {
    return [{
            name: 'model_view',
            type: 'choice',
            caption: 'Model view:',
            values: [1, 2],
            captions: ['3D view', '2D flattened'],
            initial: 1
        }, {
            name: 'text',
            type: 'text',
            initial: '',
            size: 20,
            maxLength: 20,
            caption: 'note:',
            placeholder: 'width<=length/2'
        }, {
            name: 'length',
            type: 'float',
            caption: 'Length',
            initial: 50
        }, {
            name: 'width',
            type: 'float',
            caption: 'Width',
            initial: 10
        }, {
            name: 'height',
            type: 'float',
            caption: 'Material thickness',
            initial: 3
        }, {
            name: 'numpegs',
            type: 'int',
            caption: 'No. pegs along length',
            initial: 3
        }, {
            name: 'kerf',
            type: 'float',
            caption: 'kerf/thickness to add to pegs',
            initial: 0.1,
            min: 0,
            step: 0.1
        }, {
            name: 'include_rivets',
            type: 'checkbox',
            caption: 'Include rivets/holes',
            checked: true
        }, {
            name: 'rivet_radius',
            type: 'float',
            caption: 'rivet/hole radius',
            initial: 0.5,
            min: 0,
            step: 0.1
        },
    ]
}

module.exports = {
    main,
    getParameterDefinitions
}
