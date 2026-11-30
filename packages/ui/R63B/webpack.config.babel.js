import Path from 'path'
import HtmlWebpackPlugin from 'html-webpack-plugin'

module.exports = (env, argv) => {

    return {
        target: 'web',

        context: Path.resolve(__dirname),

        entry: {
			ui: './source/app.tsx',
			client: '../../client/Habbo.ts'
		},

		resolve: {
			extensions: ['.mjs', '.js', '.jsx', '.ts', '.tsx']
		},

        plugins: [
            new HtmlWebpackPlugin({
                filename: 'index.html',
				template: './source/client.html',
				inject: false
            })
        ],

        devServer: {
            compress: true,
			historyApiFallback: true,
			contentBase: Path.resolve(__dirname, '../../../web-gallery'),
			port: 8082,
            inline: false,
            proxy: {
                '/socket.io': { target: 'http://127.0.0.1:8081', ws: true, changeOrigin: true },
                '/graphql': { target: 'http://127.0.0.1:8087', changeOrigin: true }
            }
		},
		
        module: {
            rules: [
                // Webpack 4 interoperability with legacy GraphQL/Apollo packages.
                {
                    test: /\.mjs$/,
                    include: /node_modules/,
                    type: 'javascript/auto'
                },
				{
					test: /\.(ts|tsx)$/,
					exclude: /node_modules/,
					use: [
						{
                            loader: 'ts-loader',
                            options: {
                                configFile: Path.resolve(__dirname, 'tsconfig.json'),
                                // Temporary bootstrap mode; full type checks remain outstanding.
                                transpileOnly: true
                            }
                        }
					]
				},
				{
                    test: /\.(js|jsx)$/,
                    exclude: /node_modules/,
                    use: [
                        'babel-loader'
                    ]
				},
				{
					test: /\.css$/,
					use: [
						'style-loader',
						'css-loader'
					]
				},
                {
                    test: /\.styl$/,
                    use: [
						'style-loader',
						'css-loader?-url!postcss-loader!stylus-loader',
                        'stylus-loader'
                    ]
                },
                {
                    test: /\.(pug|page)$/,
                    use: [
                        'pug-loader'
                    ]
                },
				{
	                test: /\.(woff(2)?|ttf|eot)$/,
	                use: [
						'file-loader'
					]
	            }
			]
        }

    }
}
