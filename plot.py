import sys
import pandas as pd
import seaborn as sns
import matplotlib.pyplot as plt
import io

# Set style
sns.set_theme(style="darkgrid")
plt.style.use('dark_background')

def main():
    try:
        # Args: script.py x y color chart_type
        # Default fallback
        x_col = sys.argv[1] if len(sys.argv) > 1 and sys.argv[1] != 'undefined' else 'Tarih'
        y_col = sys.argv[2] if len(sys.argv) > 2 and sys.argv[2] != 'undefined' else 'Satis_Miktari'
        color_col = sys.argv[3] if len(sys.argv) > 3 and sys.argv[3] != 'undefined' and sys.argv[3] != 'None' else None
        chart_type = sys.argv[4] if len(sys.argv) > 4 else 'line'

        # Read Data
        df = pd.read_csv('input.csv')

        # Convert Date if needed
        if 'Tarih' in x_col or 'date' in x_col.lower():
            df[x_col] = pd.to_datetime(df[x_col], errors='coerce')
            df = df.dropna(subset=[x_col])

        # Create Figure
        fig, ax = plt.subplots(figsize=(10, 6))
        
        # Colors / Aesthetics
        # Custom palette to match the neon theme
        palette = "viridis" if color_col else None
        
        # Plotting Logic
        if chart_type == 'line':
            if color_col:
                sns.lineplot(data=df, x=x_col, y=y_col, hue=color_col, marker='o', ax=ax, palette='bright')
            else:
                sns.lineplot(data=df, x=x_col, y=y_col, marker='o', color='#64ffda', ax=ax)
                
        elif chart_type == 'bar':
            if color_col:
                sns.barplot(data=df, x=x_col, y=y_col, hue=color_col, ax=ax, palette='bright')
            else:
                sns.barplot(data=df, x=x_col, y=y_col, color='#64ffda', ax=ax)
                
        elif chart_type == 'scatter':
            if color_col:
                sns.scatterplot(data=df, x=x_col, y=y_col, hue=color_col, ax=ax, palette='bright', s=100)
            else:
                sns.scatterplot(data=df, x=x_col, y=y_col, color='#64ffda', ax=ax, s=100)

        elif chart_type == 'heatmap':
            # Pivot for heatmap if possible, else 2d hist
            # Simple approach: correlation or aggregation
            if color_col:
                pivot = df.pivot_table(index=y_col, columns=x_col, values=color_col, aggfunc='count')
                sns.heatmap(pivot, cmap='viridis', ax=ax)
            else:
                # Fallback implementation for demonstration
                plt.hist2d(df[x_col].astype(str), df[y_col], bins=20, cmap='viridis')

        elif chart_type == 'area' or chart_type == 'stacked_area':
            if color_col:
                # Stacked area is complex in seaborn, use pandas plot
                pivot = df.pivot_table(index=x_col, columns=color_col, values=y_col, aggfunc='sum').fillna(0)
                pivot.plot(kind='area', stacked=True, ax=ax, colormap='viridis')
            else:
                df.set_index(x_col)[y_col].plot(kind='area', ax=ax, color='#64ffda', alpha=0.5)

        elif chart_type == 'histogram':
            if color_col:
                sns.histplot(data=df, x=x_col, hue=color_col, element="step", ax=ax, palette='bright')
            else:
                sns.histplot(data=df, x=x_col, color='#64ffda', ax=ax)

        elif chart_type == 'boxplot':
            sns.boxplot(data=df, x=x_col, y=y_col, ax=ax, palette='viridis')

        elif chart_type == 'donut':
            # Pie/Donut
            data = df.groupby(x_col)[y_col].sum()
            ax.pie(data, labels=data.index, autopct='%1.1f%%', startangle=90, colors=sns.color_palette('viridis', len(data)))
            circle = plt.Circle((0,0), 0.70, fc='#0a192f')
            fig.gca().add_artist(circle)
            
        else:
            # Fallback
            sns.lineplot(data=df, x=x_col, y=y_col, ax=ax, color='#64ffda')

        # Styling
        ax.set_facecolor('#112240')
        fig.patch.set_facecolor('#0a192f')
        
        ax.tick_params(colors='#8892b0')
        ax.xaxis.label.set_color('#ccd6f6')
        ax.yaxis.label.set_color('#ccd6f6')
        ax.title.set_color('#ccd6f6')
        
        plt.title(f"{chart_type.upper()}: {y_col} vs {x_col}")
        plt.tight_layout()
        
        # Save
        plt.savefig('public/chart_output.png', dpi=150, bbox_inches='tight')
        print("Success")

    except Exception as e:
        print(f"Error: {e}")
        sys.exit(1)

if __name__ == "__main__":
    main()
